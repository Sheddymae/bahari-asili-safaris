import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';
import { logAdminAction } from '@/lib/audit-log';
import { getClientIp } from '@/lib/rate-limit';
import { supplierGateState, setBookingStatus } from '@/lib/reservation-ledger';
import { dispatchNotification } from '@/lib/notifications';
import type { Booking } from '@/lib/supabase';

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Supplier confirmation gate.
 *
 * `request` marks the supplier services as pending and moves the reservation to
 * `supplier_confirmation_pending`. `record` writes the supplier's answer. A
 * reservation only becomes `confirmed` when nothing is pending or declined and
 * money has at least been part-paid — payment alone never confirms a booking.
 */
export async function POST(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    const { data: booking, error: bookingError } = await admin
      .from('bookings')
      .select('*')
      .eq('id', id)
      .maybeSingle<Booking>();

    if (bookingError || !booking) {
      return NextResponse.json({ success: false, error: 'Reservation not found.' }, { status: 404 });
    }

    const { data: items, error: itemsError } = await admin
      .from('reservation_items')
      .select('*')
      .eq('booking_id', booking.id)
      .order('sort_order', { ascending: true });

    if (itemsError) {
      console.error('Supplier confirmation items error:', itemsError.message);
      return NextResponse.json({ success: false, error: 'Failed to load reservation services.' }, { status: 500 });
    }

    const supplierItems = (items || []).filter(
      (item: unknown) => (item as { supplier_id: number | null }).supplier_id != null,
    ) as Array<Record<string, unknown>>;

    if (supplierItems.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'This reservation has no supplier services. Add a supplier to a service line first.',
        },
        { status: 400 },
      );
    }

    const requestedItemId = body.item_id === undefined || body.item_id === '' ? null : Number(body.item_id);
    const targets = requestedItemId
      ? supplierItems.filter((item) => Number(item.id) === requestedItemId)
      : supplierItems;

    if (targets.length === 0) {
      return NextResponse.json({ success: false, error: 'Service not found on this reservation.' }, { status: 404 });
    }

    if (action === 'request') {
      const ids = targets.map((item) => Number(item.id));
      const { error } = await admin
        .from('reservation_items')
        .update({ supplier_confirmation_status: 'pending' })
        .in('id', ids);
      if (error) {
        console.error('Supplier request error:', error.message);
        return NextResponse.json({ success: false, error: 'Failed to mark the supplier as pending.' }, { status: 500 });
      }

      await admin.from('supplier_confirmations').insert(
        targets.map((item) => ({
          booking_id: booking.id,
          reservation_item_id: Number(item.id),
          supplier_id: (item.supplier_id as number) ?? null,
          status: 'pending',
          notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : null,
          confirmed_by: session.username,
        })),
      );

      await admin.from('bookings').update({ supplier_confirmation_required: true }).eq('id', booking.id);

      const current = String(booking.booking_status || 'new_enquiry');
      let advanced = booking;
      if (['awaiting_payment', 'partially_paid', 'quotation_sent', 'awaiting_customer', 'new_enquiry'].includes(current)) {
        const result = await setBookingStatus(admin, booking, 'supplier_confirmation_pending', {
          reason: 'Supplier confirmation requested',
          changedBy: session.username,
          changedByRole: session.role,
        });
        if (result.ok) advanced = result.booking;
      }

      await logAdminAction({
        username: session.username,
        role: session.role,
        action: 'supplier_confirmation',
        targetType: 'booking',
        targetId: booking.id,
        ip: getClientIp(req),
        userAgent: req.headers.get('user-agent') || undefined,
        metadata: { operation: 'request', items: targets.map((item) => item.id) },
      });

      return NextResponse.json({ success: true, booking: advanced, gate: await supplierGateState(admin, Number(booking.id)) });
    }

    if (action !== 'record') {
      return NextResponse.json({ success: false, error: 'Unknown action.' }, { status: 400 });
    }

    const status = String(body.status || 'confirmed');
    if (!['confirmed', 'declined', 'pending', 'cancelled'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid confirmation status.' }, { status: 400 });
    }

    const supplierBookingRef =
      typeof body.supplier_booking_ref === 'string' && body.supplier_booking_ref.trim()
        ? body.supplier_booking_ref.trim().slice(0, 200)
        : null;
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : null;

    const itemStatus =
      status === 'confirmed' ? 'confirmed' : status === 'declined' ? 'declined' : status === 'cancelled' ? 'declined' : 'pending';

    const { error: updateError } = await admin
      .from('reservation_items')
      .update({
        supplier_confirmation_status: itemStatus,
        ...(supplierBookingRef ? { supplier_booking_ref: supplierBookingRef } : {}),
      })
      .in('id', targets.map((item) => Number(item.id)));

    if (updateError) {
      console.error('Supplier record error:', updateError.message);
      return NextResponse.json({ success: false, error: 'Failed to record the supplier confirmation.' }, { status: 500 });
    }

    const now = new Date().toISOString();
    await admin.from('supplier_confirmations').insert(
      targets.map((item) => ({
        booking_id: booking.id,
        reservation_item_id: Number(item.id),
        supplier_id: (item.supplier_id as number) ?? null,
        status,
        supplier_booking_ref: supplierBookingRef,
        confirmed_at: status === 'confirmed' ? now : null,
        confirmed_by: session.username,
        notes,
      })),
    );

    const gate = await supplierGateState(admin, Number(booking.id));
    let updated: Booking = booking;
    let advancedTo: string | null = null;
    let note = 'Supplier response recorded.';

    if (status === 'confirmed' && gate.pending === 0 && gate.declined === 0) {
      if (booking.payment_status === 'paid' || booking.payment_status === 'partial') {
        const result = await setBookingStatus(admin, booking, 'confirmed', {
          reason: `All suppliers confirmed${supplierBookingRef ? ` (${supplierBookingRef})` : ''}`,
          changedBy: session.username,
          changedByRole: session.role,
        });
        if (result.ok) {
          updated = result.booking;
          advancedTo = 'confirmed';
          note = 'All suppliers confirmed; reservation confirmed.';
        } else {
          note = result.error;
        }
      } else {
        note = 'All suppliers confirmed. The reservation stays unconfirmed until a payment is recorded.';
      }
    } else if (gate.pending > 0) {
      note = `Recorded. ${gate.pending} supplier confirmation${gate.pending === 1 ? '' : 's'} still pending.`;
    } else if (gate.declined > 0) {
      note = 'A supplier declined. Contact the customer before continuing.';
    }

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'supplier_confirmation',
      targetType: 'booking',
      targetId: booking.id,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'record', status, supplier_booking_ref: supplierBookingRef, items: targets.map((item) => item.id) },
    });

    if (advancedTo === 'confirmed') {
      dispatchNotification({ template: 'booking_confirmed', booking: updated, channel: 'email' }).catch(() => undefined);
    }

    return NextResponse.json({ success: true, booking: updated, gate, advancedTo, message: note });
  } catch (err) {
    console.error('Supplier confirmation route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from('supplier_confirmations')
      .select('*, suppliers(name), reservation_items(title)')
      .eq('booking_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supplier confirmations list error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to load confirmations.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, confirmations: data || [], gate: await supplierGateState(admin, Number(id)) });
  } catch (err) {
    console.error('Supplier confirmations route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
