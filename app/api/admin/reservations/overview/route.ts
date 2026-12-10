import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';

/**
 * GET /api/admin/reservations/overview
 *
 * Powers the Reservations landing page. Counters come from the SQL aggregate
 * (`get_reservation_overview`), so they stay correct as the table grows instead
 * of being recomputed from a 100-row page.
 */
export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();

  try {
    const admin = getSupabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);

    const [counters, enquiries, departures, balances, supplierPending] = await Promise.all([
      admin.rpc('get_reservation_overview'),
      admin
        .from('bookings')
        .select('id, booking_ref, first_name, last_name, email, safari_name, booking_type, arrival_date, created_at, booking_status, total_price, currency')
        .eq('is_deleted', false)
        .eq('booking_status', 'new_enquiry')
        .order('created_at', { ascending: false })
        .limit(6),
      admin
        .from('bookings')
        .select('id, booking_ref, first_name, last_name, safari_name, arrival_date, adults, children, booking_status, payment_status, total_price, amount_paid, currency')
        .eq('is_deleted', false)
        .gte('arrival_date', today)
        .in('booking_status', ['confirmed', 'supplier_confirmation_pending', 'partially_paid', 'awaiting_payment'])
        .order('arrival_date', { ascending: true })
        .limit(6),
      admin
        .from('bookings')
        .select('id, booking_ref, first_name, last_name, total_price, amount_paid, balance_due, currency, booking_status, payment_status')
        .eq('is_deleted', false)
        .gt('balance_due', 0)
        .not('booking_status', 'in', '(cancelled,refunded)')
        .order('balance_due', { ascending: false })
        .limit(6),
      admin
        .from('reservation_items')
        .select('id, booking_id, title, supplier_confirmation_status, suppliers(name), bookings(booking_ref)')
        .eq('supplier_confirmation_status', 'pending')
        .order('created_at', { ascending: true })
        .limit(6),
    ]);

    /*
     * The counters come from the migration's SQL aggregate. Until that
     * migration reaches the connected project the RPC does not exist; the page
     * still has to open, so say so plainly instead of showing a wall of zeros.
     */
    const degraded = Boolean(counters.error);
    if (counters.error) {
      console.warn('Overview aggregate unavailable:', counters.error.message);
    }

    return NextResponse.json({
      success: true,
      degraded,
      notice: degraded
        ? 'Reservation counters need the 2026-12-10 reservation migration. The list and detail pages still work.'
        : null,
      stats: (counters.data as Record<string, number>) || {},
      newEnquiries: enquiries.data || [],
      upcomingDepartures: departures.data || [],
      outstandingBalances: balances.data || [],
      pendingSupplierItems: supplierPending.data || [],
    });
  } catch (err) {
    console.error('Overview route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
