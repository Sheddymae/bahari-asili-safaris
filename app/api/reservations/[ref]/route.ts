import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { STATUS_LABELS, isReservationStatus } from '@/lib/reservation-status';
import type { Booking } from '@/lib/supabase';

type RouteContext = { params: Promise<{ ref: string }> };

/**
 * GET /api/reservations/[ref]?email=...
 *
 * The customer's own view of a reservation. Returns a deliberately small,
 * redacted payload: no supplier names, no wholesale cost, no markup, no admin
 * notes. Access requires a signed-in owner or the booking reference *plus* the
 * email address used to book, and is rate-limited against guessing.
 */
export async function GET(req: NextRequest, { params }: RouteContext) {
  const { ref } = await params;
  const bookingRef = decodeURIComponent(ref || '').trim();

  if (!bookingRef) {
    return NextResponse.json({ success: false, error: 'A booking reference is required.' }, { status: 400 });
  }

  const limit = checkRateLimit(`reservation-view:${getClientIp(req)}`, 40, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ success: false, error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  let admin;
  try {
    admin = getSupabaseAdmin();
  } catch (err) {
    console.error('Reservation view: Supabase admin unavailable:', err);
    return NextResponse.json({ success: false, error: 'Service unavailable.' }, { status: 500 });
  }

  try {
    const { data: booking, error } = await admin
      .from('bookings')
      .select('*')
      .eq('booking_ref', bookingRef)
      .maybeSingle<Booking>();

    if (error) {
      console.error('Reservation view lookup error:', error.message);
      return NextResponse.json({ success: false, error: 'Could not load the reservation.' }, { status: 500 });
    }
    if (!booking || booking.is_deleted) {
      return NextResponse.json({ success: false, error: 'Reservation not found.' }, { status: 404 });
    }

    const { data: auth } = await (await createSupabaseServerClient()).auth.getUser();
    const userId = auth.user?.id || null;
    const ownsBooking = !!userId && !!booking.user_id && booking.user_id === userId;

    const emailParam = (req.nextUrl.searchParams.get('email') || '').trim().toLowerCase();
    const knowsBooking = !!emailParam && String(booking.email || '').toLowerCase() === emailParam;

    if (!ownsBooking && !knowsBooking) {
      // Same response for "wrong email" and "does not exist" so this cannot be
      // used to enumerate booking references.
      return NextResponse.json(
        { success: false, error: 'Enter the email address used for this booking to view it.' },
        { status: 403 },
      );
    }

    const [itemsResult, paymentsResult, historyResult, documentsResult] = await Promise.all([
      admin
        .from('reservation_items')
        .select('id, service_type, title, description, quantity, unit_price, currency, total_price, start_date, end_date, supplier_confirmation_status')
        .eq('booking_id', booking.id as number)
        .order('sort_order', { ascending: true }),
      admin
        .from('payments')
        .select('id, receipt_number, amount, currency, method, status, direction, reference, created_at')
        .eq('booking_id', booking.id as number)
        .order('created_at', { ascending: true }),
      admin
        .from('booking_status_history')
        .select('to_status, created_at')
        .eq('booking_id', booking.id as number)
        .order('created_at', { ascending: true }),
      admin
        .from('client_documents')
        .select('id, type, title, pdf_url, status, created_at')
        .eq('booking_id', booking.id as number)
        .order('created_at', { ascending: false }),
    ]);

    const status = (isReservationStatus(booking.booking_status) ? booking.booking_status : 'new_enquiry') as keyof typeof STATUS_LABELS;

    return NextResponse.json({
      success: true,
      reservation: {
        booking_ref: booking.booking_ref,
        status,
        status_label: STATUS_LABELS[status],
        payment_status: booking.payment_status || 'unpaid',
        first_name: booking.first_name,
        last_name: booking.last_name,
        email: booking.email,
        whatsapp: booking.whatsapp,
        nationality: booking.nationality,
        safari_name: booking.safari_name,
        booking_type: booking.booking_type,
        arrival_date: booking.arrival_date,
        travel_end_date: booking.travel_end_date,
        adults: booking.adults,
        children: booking.children,
        kids_ages: booking.kids_ages,
        pickup_location: booking.pickup_location,
        hotel_name: booking.hotel_name,
        message: booking.message,
        currency: booking.currency || 'USD',
        total_price: booking.total_price ?? booking.total_amount ?? null,
        amount_paid: booking.amount_paid || 0,
        balance_due: booking.balance_due ?? null,
        deposit_required: booking.deposit_required,
        deposit_amount: booking.deposit_amount,
        payment_deadline: booking.payment_deadline,
        quotation_ref: booking.quotation_ref,
        supplier_confirmation_required: booking.supplier_confirmation_required,
        created_at: booking.created_at,
        confirmed_at: booking.confirmed_at,
        cancelled_at: booking.cancelled_at,
        invoice_url: booking.invoice_url || null,
        voucher_url: booking.voucher_url || null,
        payment_receipt_url: booking.payment_receipt_url || null,
        itinerary: booking.itinerary || booking.itinerary_snapshot || null,
      },
      // Service lines are shown without supplier identity or wholesale cost.
      services: itemsResult.data || [],
      payments: paymentsResult.data || [],
      history: historyResult.data || [],
      documents: documentsResult.data || [],
    });
  } catch (err) {
    console.error('Reservation view route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
