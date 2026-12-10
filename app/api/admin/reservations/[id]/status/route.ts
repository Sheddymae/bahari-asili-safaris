import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';
import { logAdminAction } from '@/lib/audit-log';
import { getClientIp } from '@/lib/rate-limit';
import { setBookingStatus } from '@/lib/reservation-ledger';
import { notifyStatusChange } from '@/lib/notifications';
import {
  STATUS_LABELS,
  allowedTransitions,
  isReservationStatus,
  type ReservationStatus,
} from '@/lib/reservation-status';
import type { Booking } from '@/lib/supabase';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const body = await req.json().catch(() => ({}));
    const status = body.status;

    if (!isReservationStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${Object.keys(STATUS_LABELS).join(', ')}.`,
        },
        { status: 400 },
      );
    }

    const { data: booking, error } = await admin
      .from('bookings')
      .select('*')
      .eq('id', id)
      .maybeSingle<Booking>();

    if (error || !booking) {
      return NextResponse.json({ success: false, error: 'Reservation not found.' }, { status: 404 });
    }

    const from = (booking.booking_status || 'new_enquiry') as ReservationStatus;
    if (!allowedTransitions(from).includes(status) && from !== status) {
      return NextResponse.json(
        {
          success: false,
          error: `"${STATUS_LABELS[from]}" cannot move directly to "${STATUS_LABELS[status]}".`,
          allowed: allowedTransitions(from),
        },
        { status: 409 },
      );
    }

    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 1000) : '';

    if (status === 'cancelled' && !reason) {
      return NextResponse.json({ success: false, error: 'A cancellation reason is required.' }, { status: 400 });
    }

    const result = await setBookingStatus(admin, booking, status, {
      reason: reason || undefined,
      changedBy: session.username,
      changedByRole: session.role,
    });

    if (!result.ok) {
      return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    }

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'reservation_status_change',
      targetType: 'booking',
      targetId: booking.id,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { from, to: status, reason: reason || null },
    });

    // Never let a notification failure undo the status change.
    const notification = await notifyStatusChange(result.booking, from, status).catch(() => null);

    return NextResponse.json({ success: true, booking: result.booking, notification });
  } catch (err) {
    console.error('Reservation status route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const [{ data: booking }, { data: history }] = await Promise.all([
      admin.from('bookings').select('id, booking_ref, booking_status, reservation_status, payment_status').eq('id', id).maybeSingle(),
      admin.from('booking_status_history').select('*').eq('booking_id', id).order('created_at', { ascending: false }).limit(100),
    ]);

    if (!booking) return NextResponse.json({ success: false, error: 'Reservation not found.' }, { status: 404 });

    const current = isReservationStatus(booking.booking_status) ? booking.booking_status : 'new_enquiry';
    return NextResponse.json({
      success: true,
      booking,
      history: history || [],
      allowed: allowedTransitions(current),
    });
  } catch (err) {
    console.error('Reservation status history error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
