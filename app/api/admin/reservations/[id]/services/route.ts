import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';
import { logAdminAction } from '@/lib/audit-log';
import { getClientIp } from '@/lib/rate-limit';
import type { AdminRole } from '@/lib/admin-auth';
import type { Booking } from '@/lib/supabase';

type RouteContext = { params: Promise<{ id: string }> };

const SERVICE_TYPES = ['safari', 'excursion', 'transfer', 'hotel', 'package', 'other'];
const CURRENCIES = ['USD', 'KES', 'EUR', 'GBP'];
const CONFIRMATION_STATES = ['not_required', 'pending', 'confirmed', 'declined'];

function text(value: unknown, max = 1000): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function decimals(value: unknown): number | null {
  if (value === '' || value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : null;
}

async function loadBooking(admin: ReturnType<typeof getSupabaseAdmin>, id: string) {
  const { data, error } = await admin.from('bookings').select('*').eq('id', id).maybeSingle<Booking>();
  return { booking: data, error };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from('reservation_items')
      .select('*, suppliers(id, name, category, default_currency, payment_terms)')
      .eq('booking_id', id)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (error) {
      console.error('Reservation items list error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to load reservation services.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, items: data || [] });
  } catch (err) {
    console.error('Reservation items route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const body = await req.json().catch(() => ({}));
    const { booking, error: bookingError } = await loadBooking(admin, id);
    if (bookingError || !booking) {
      return NextResponse.json({ success: false, error: 'Reservation not found.' }, { status: 404 });
    }

    if (body.action === 'recalculate') {
      return recalculate(admin, booking, session, req);
    }

    const title = text(body.title, 200);
    if (!title) {
      return NextResponse.json({ success: false, error: 'A service title is required.' }, { status: 400 });
    }

    const serviceType = SERVICE_TYPES.includes(String(body.service_type)) ? String(body.service_type) : 'other';
    const currency = CURRENCIES.includes(String(body.currency))
      ? String(body.currency)
      : (booking.currency as string) || 'USD';
    const quantity = decimals(body.quantity) ?? 1;
    if (quantity <= 0) {
      return NextResponse.json({ success: false, error: 'Quantity must be greater than zero.' }, { status: 400 });
    }
    const unitPrice = decimals(body.unit_price) ?? 0;
    if (unitPrice < 0) {
      return NextResponse.json({ success: false, error: 'Selling price cannot be negative.' }, { status: 400 });
    }
    const supplierCost = decimals(body.supplier_cost);
    if (supplierCost != null && supplierCost < 0) {
      return NextResponse.json({ success: false, error: 'Supplier cost cannot be negative.' }, { status: 400 });
    }

    const supplierId = decimals(body.supplier_id);
    const confirmationStatus = (() => {
      if (supplierId == null) return 'not_required';
      const requested = String(body.supplier_confirmation_status || 'pending');
      return CONFIRMATION_STATES.includes(requested) && requested !== 'not_required' ? requested : 'pending';
    })();

    const { data, error } = await admin
      .from('reservation_items')
      .insert({
        booking_id: booking.id,
        service_type: serviceType,
        title,
        description: text(body.description, 2000),
        supplier_id: supplierId,
        supplier_service_id: decimals(body.supplier_service_id),
        supplier_cost: supplierCost,
        supplier_currency: supplierId != null ? (CURRENCIES.includes(String(body.supplier_currency)) ? String(body.supplier_currency) : currency) : null,
        quantity,
        unit_price: unitPrice,
        currency,
        start_date: dateOnly(body.start_date),
        end_date: dateOnly(body.end_date),
        supplier_confirmation_status: confirmationStatus,
        supplier_booking_ref: text(body.supplier_booking_ref, 200),
        sort_order: Math.trunc(decimals(body.sort_order) ?? 0),
        details: body.details && typeof body.details === 'object' ? body.details : {},
      })
      .select('*, suppliers(id, name, category, default_currency, payment_terms)')
      .maybeSingle();

    if (error) {
      console.error('Reservation item create error:', error.message, error.details);
      return NextResponse.json({ success: false, error: 'Failed to add the service.' }, { status: 500 });
    }

    if (supplierId != null) {
      await admin
        .from('bookings')
        .update({ supplier_confirmation_required: true })
        .eq('id', booking.id);
    }

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'reservation_service_change',
      targetType: 'reservation_item',
      targetId: data?.id,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'create', booking_id: booking.id, title, supplier_id: supplierId },
    });

    return NextResponse.json({ success: true, item: data });
  } catch (err) {
    console.error('Reservation item create route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const body = await req.json().catch(() => ({}));
    const itemId = decimals(body.id ?? body.item_id);
    if (itemId == null) {
      return NextResponse.json({ success: false, error: 'A service id is required.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) {
      const title = text(body.title, 200);
      if (!title) return NextResponse.json({ success: false, error: 'Title cannot be empty.' }, { status: 400 });
      updates.title = title;
    }
    if (body.description !== undefined) updates.description = text(body.description, 2000);
    if (body.service_type !== undefined && SERVICE_TYPES.includes(String(body.service_type))) {
      updates.service_type = String(body.service_type);
    }
    if (body.currency !== undefined && CURRENCIES.includes(String(body.currency))) updates.currency = String(body.currency);
    if (body.quantity !== undefined) {
      const quantity = decimals(body.quantity);
      if (quantity == null || quantity <= 0) {
        return NextResponse.json({ success: false, error: 'Quantity must be greater than zero.' }, { status: 400 });
      }
      updates.quantity = quantity;
    }
    if (body.unit_price !== undefined) {
      const unitPrice = decimals(body.unit_price);
      if (unitPrice == null || unitPrice < 0) {
        return NextResponse.json({ success: false, error: 'Selling price cannot be negative.' }, { status: 400 });
      }
      updates.unit_price = unitPrice;
    }
    if (body.supplier_cost !== undefined) {
      const supplierCost = decimals(body.supplier_cost);
      if (supplierCost != null && supplierCost < 0) {
        return NextResponse.json({ success: false, error: 'Supplier cost cannot be negative.' }, { status: 400 });
      }
      updates.supplier_cost = supplierCost;
    }
    if (body.supplier_currency !== undefined) {
      updates.supplier_currency = CURRENCIES.includes(String(body.supplier_currency)) ? String(body.supplier_currency) : null;
    }
    if (body.supplier_id !== undefined) {
      const supplierId = decimals(body.supplier_id);
      updates.supplier_id = supplierId;
      if (supplierId != null && body.supplier_confirmation_status === undefined) {
        updates.supplier_confirmation_status = 'pending';
      }
    }
    if (body.supplier_confirmation_status !== undefined && CONFIRMATION_STATES.includes(String(body.supplier_confirmation_status))) {
      updates.supplier_confirmation_status = String(body.supplier_confirmation_status);
    }
    if (body.supplier_booking_ref !== undefined) updates.supplier_booking_ref = text(body.supplier_booking_ref, 200);
    if (body.start_date !== undefined) updates.start_date = dateOnly(body.start_date);
    if (body.end_date !== undefined) updates.end_date = dateOnly(body.end_date);
    if (body.sort_order !== undefined) updates.sort_order = Math.trunc(decimals(body.sort_order) ?? 0);
    if (body.details !== undefined && typeof body.details === 'object') updates.details = body.details;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'Nothing to update.' }, { status: 400 });
    }

    const { data, error } = await admin
      .from('reservation_items')
      .update(updates)
      .eq('id', itemId)
      .eq('booking_id', id)
      .select('*, suppliers(id, name, category, default_currency, payment_terms)')
      .maybeSingle();

    if (error) {
      console.error('Reservation item update error:', error.message, error.details);
      return NextResponse.json({ success: false, error: 'Failed to update the service.' }, { status: 500 });
    }
    if (!data) return NextResponse.json({ success: false, error: 'Service not found on this reservation.' }, { status: 404 });

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'reservation_service_change',
      targetType: 'reservation_item',
      targetId: itemId,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'update', booking_id: id, fields: Object.keys(updates) },
    });

    return NextResponse.json({ success: true, item: data });
  } catch (err) {
    console.error('Reservation item update route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const { searchParams } = new URL(req.url);
    const itemId = Number(searchParams.get('id'));
    if (!Number.isFinite(itemId)) {
      return NextResponse.json({ success: false, error: 'A service id is required.' }, { status: 400 });
    }

    const { error } = await admin
      .from('reservation_items')
      .delete()
      .eq('id', itemId)
      .eq('booking_id', id);

    if (error) {
      console.error('Reservation item delete error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to remove the service.' }, { status: 500 });
    }

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'reservation_service_change',
      targetType: 'reservation_item',
      targetId: itemId,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'delete', booking_id: id },
    });

    return NextResponse.json({ success: true, deleted: true });
  } catch (err) {
    console.error('Reservation item delete route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

async function recalculate(
  admin: ReturnType<typeof getSupabaseAdmin>,
  booking: Booking,
  session: { username: string; role: AdminRole },
  req: NextRequest,
) {
  const { data: items, error } = await admin
    .from('reservation_items')
    .select('total_price, currency')
    .eq('booking_id', booking.id);

  if (error) {
    console.error('Reservation recalculate error:', error.message);
    return NextResponse.json({ success: false, error: 'Failed to read the services.' }, { status: 500 });
  }

  const currencies = new Set((items || []).map((item: unknown) => (item as { currency: string }).currency));
  if (currencies.size > 1) {
    return NextResponse.json(
      { success: false, error: 'Services use different currencies. Normalise them before recalculating.' },
      { status: 400 },
    );
  }

  const subtotal = (items || []).reduce(
    (sum: number, item: unknown) => sum + Number((item as { total_price: number | string }).total_price || 0),
    0,
  );
  const discount = Number(booking.discount || 0);
  const tax = Number(booking.tax || 0);
  const total = Math.max(0, Number((subtotal - discount + tax).toFixed(2)));
  const amountPaid = Number(booking.amount_paid || 0);
  const balanceDue = Math.max(0, Number((total - amountPaid).toFixed(2)));

  const { data, error: updateError } = await admin
    .from('bookings')
    .update({
      total_price: total,
      total_amount: total,
      balance_due: balanceDue,
      payment_status: total > 0 && amountPaid >= total ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid',
      invoice_status: total > 0 && amountPaid >= total ? 'paid' : amountPaid > 0 ? 'partially_paid' : 'draft',
    })
    .eq('id', booking.id)
    .select()
    .maybeSingle<Booking>();

  if (updateError) {
    console.error('Reservation recalculate update error:', updateError.message);
    return NextResponse.json({ success: false, error: 'Failed to update the reservation total.' }, { status: 500 });
  }

  await logAdminAction({
    username: session.username,
    role: session.role,
    action: 'reservation_service_change',
    targetType: 'booking',
    targetId: booking.id,
    ip: getClientIp(req),
    userAgent: req.headers.get('user-agent') || undefined,
    metadata: { operation: 'recalculate', subtotal, total, item_count: items?.length || 0 },
  });

  return NextResponse.json({ success: true, booking: data, subtotal, total, itemCount: items?.length || 0 });
}
