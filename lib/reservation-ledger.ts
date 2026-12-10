import type { SupabaseClient } from '@supabase/supabase-js';
import type { Booking } from '@/lib/supabase';
import { canTransition, type ReservationStatus } from '@/lib/reservation-status';

/**
 * Money and lifecycle helpers shared by the payment webhook, the admin
 * confirmation route and the status route.
 *
 * `bookings.amount_paid` / `balance_due` stay the authoritative running totals,
 * exactly like the existing admin `record_payment` action, so the two paths
 * cannot disagree.
 */

export function computePaymentTotals(booking: Booking, addedAmount: number) {
  const total = Number(booking.total_price ?? booking.total_amount ?? 0);
  const previousPaid = Number(booking.amount_paid || 0);
  const amountPaid = Math.max(0, previousPaid + addedAmount);
  const balanceDue = total > 0 ? Math.max(0, Number((total - amountPaid).toFixed(2))) : 0;

  const paymentStatus: NonNullable<Booking['payment_status']> =
    total > 0 && amountPaid >= total ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid';

  const invoiceStatus: NonNullable<Booking['invoice_status']> =
    paymentStatus === 'paid' ? 'paid' : paymentStatus === 'partial' ? 'partially_paid' : 'draft';

  return { total, amountPaid, balanceDue, paymentStatus, invoiceStatus };
}

export async function creditBooking(
  admin: SupabaseClient,
  booking: Booking,
  amount: number,
): Promise<Booking | null> {
  const totals = computePaymentTotals(booking, amount);
  const { data, error } = await admin
    .from('bookings')
    .update({
      amount_paid: totals.amountPaid,
      balance_due: totals.balanceDue,
      payment_status: totals.paymentStatus,
      invoice_status: totals.invoiceStatus,
      payment_date: new Date().toISOString(),
    })
    .eq('id', booking.id as number)
    .select()
    .maybeSingle<Booking>();

  if (error) {
    console.error('creditBooking failed:', error.message, error.details);
    return null;
  }
  return data;
}

/**
 * True when every line item that represents an external supplier has been
 * confirmed. A booking with no supplier items needs no supplier confirmation.
 */
export async function supplierGateState(
  admin: SupabaseClient,
  bookingId: number,
): Promise<{ required: boolean; pending: number; declined: number; confirmed: number }> {
  const { data, error } = await admin
    .from('reservation_items')
    .select('supplier_confirmation_status')
    .eq('booking_id', bookingId);

  if (error) {
    console.error('supplierGateState failed:', error.message);
    return { required: false, pending: 0, declined: 0, confirmed: 0 };
  }

  const rows = (data || []) as Array<{ supplier_confirmation_status: string }>;
  const pending = rows.filter((row) => row.supplier_confirmation_status === 'pending').length;
  const declined = rows.filter((row) => row.supplier_confirmation_status === 'declined').length;
  const confirmed = rows.filter((row) => row.supplier_confirmation_status === 'confirmed').length;
  return { required: pending > 0 || declined > 0 || confirmed > 0, pending, declined, confirmed };
}

export interface AdvanceResult {
  status: ReservationStatus | null;
  booking: Booking | null;
  reason: string;
}

/**
 * After money or a supplier confirmation lands, move the booking forward —
 * but never straight to `confirmed` while a supplier is still unconfirmed.
 */
export async function advanceAfterPayment(
  admin: SupabaseClient,
  booking: Booking,
): Promise<AdvanceResult> {
  const current = (booking.booking_status || 'new_enquiry') as ReservationStatus;
  const gate = await supplierGateState(admin, booking.id as number);
  const paid = booking.payment_status === 'paid';

  let next: ReservationStatus | null = null;

  if (gate.pending > 0 || gate.declined > 0) {
    next = 'supplier_confirmation_pending';
  } else if (paid && gate.required) {
    // Everything the supplier had to say is in and the money is settled.
    next = canTransition(current, 'confirmed') ? 'confirmed' : null;
  } else if (paid) {
    next = canTransition(current, 'confirmed') ? 'confirmed' : null;
  } else if (booking.payment_status === 'partial') {
    next = canTransition(current, 'partially_paid') ? 'partially_paid' : null;
  }

  if (!next || next === current) {
    return { status: null, booking: null, reason: 'No lifecycle change required.' };
  }

  const { data, error } = await admin
    .from('bookings')
    .update({ booking_status: next })
    .eq('id', booking.id as number)
    .select()
    .maybeSingle<Booking>();

  if (error) {
    console.error('advanceAfterPayment failed:', error.message, error.details);
    return { status: null, booking: null, reason: error.message };
  }

  await admin.from('booking_status_history').insert({
    booking_id: booking.id,
    from_status: current,
    to_status: next,
    reason: 'Automatic advance after verified payment / supplier confirmation',
    changed_by: 'system',
    changed_by_role: 'system',
  });

  return { status: next, booking: data, reason: 'Advanced automatically.' };
}

/**
 * Central status write used by the admin status route.
 * Returns an error string when the transition is not allowed.
 */
export async function setBookingStatus(
  admin: SupabaseClient,
  booking: Booking,
  toStatus: ReservationStatus,
  context: { reason?: string; changedBy?: string; changedByRole?: string } = {},
): Promise<{ ok: true; booking: Booking } | { ok: false; error: string; status: number }> {
  const fromStatus = (booking.booking_status || 'new_enquiry') as ReservationStatus;
  if (!canTransition(fromStatus, toStatus)) {
    return {
      ok: false,
      status: 409,
      error: `A reservation cannot move from "${fromStatus}" to "${toStatus}".`,
    };
  }

  if (toStatus === 'confirmed') {
    const gate = await supplierGateState(admin, booking.id as number);
    if (gate.pending > 0 || gate.declined > 0) {
      return {
        ok: false,
        status: 409,
        error:
          'Every external supplier must be confirmed before this reservation can be marked confirmed.',
      };
    }
    if (booking.payment_status !== 'paid' && booking.payment_status !== 'partial') {
      return {
        ok: false,
        status: 409,
        error: 'Record a deposit or full payment before confirming the reservation.',
      };
    }
  }

  const { data, error } = await admin
    .from('bookings')
    .update({
      booking_status: toStatus,
      ...(toStatus === 'cancelled'
        ? { cancellation_reason: context.reason || null, cancelled_at: new Date().toISOString() }
        : {}),
      ...(toStatus === 'confirmed' ? { confirmed_at: new Date().toISOString() } : {}),
      ...(toStatus === 'refund_pending' || toStatus === 'refunded'
        ? { refund_status: toStatus }
        : {}),
    })
    .eq('id', booking.id as number)
    .select()
    .maybeSingle<Booking>();

  if (error || !data) {
    return { ok: false, status: 500, error: error?.message || 'Failed to update the reservation status.' };
  }

  await admin.from('booking_status_history').insert({
    booking_id: booking.id,
    from_status: fromStatus,
    to_status: toStatus,
    reason: context.reason || null,
    changed_by: context.changedBy || null,
    changed_by_role: context.changedByRole || null,
  });

  return { ok: true, booking: data };
}
