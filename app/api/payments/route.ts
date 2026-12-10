import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPaymentProvider, listPaymentProviders, webhookUrl } from '@/lib/payments/providers';
import type { PaymentCurrency } from '@/lib/payments/types';
import { BOOKING_EMAIL } from '@/lib/contact-info';
import { SITE_URL } from '@/lib/site';
import type { Booking } from '@/lib/supabase';

/**
 * Customer-initiated payments.
 *
 * The amount is always derived from the reservation on the server. A browser
 * can choose *which* purpose (deposit / balance) to settle, never how much.
 */

const CURRENCIES: PaymentCurrency[] = ['USD', 'KES', 'EUR', 'GBP'];

function receiptNumber(bookingRef: string): string {
  const stamp = `${Date.now()}`.slice(-6);
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PAY-${bookingRef}-${stamp}${random}`;
}

function methodFor(provider: string): 'Card' | 'M-Pesa' | 'PayPal' | 'Link' {
  if (provider === 'mpesa') return 'M-Pesa';
  if (provider === 'paypal') return 'PayPal';
  return 'Card';
}

export async function GET() {
  // Public catalogue only: labels, currencies and whether each gateway is live.
  // Never returns keys.
  return NextResponse.json({
    success: true,
    providers: listPaymentProviders().map(({ id, label, currencies, configured }) => ({
      id,
      label,
      currencies,
      configured,
    })),
  });
}

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(`payment-init:${getClientIp(req)}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many payment attempts. Please wait a few minutes.' },
      { status: 429 },
    );
  }

  let admin;
  try {
    admin = getSupabaseAdmin();
  } catch (err) {
    console.error('Payment init: Supabase admin unavailable:', err);
    return NextResponse.json({ success: false, error: 'Payment service is unavailable.' }, { status: 500 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const bookingRef = String(body.booking_ref || body.bookingRef || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const purpose = ['deposit', 'balance', 'full'].includes(String(body.purpose))
      ? String(body.purpose)
      : 'deposit';
    const providerId = String(body.provider || '').trim();

    if (!bookingRef) {
      return NextResponse.json({ success: false, error: 'A booking reference is required.' }, { status: 400 });
    }

    const { data: booking, error: bookingError } = await admin
      .from('bookings')
      .select('*')
      .eq('booking_ref', bookingRef)
      .maybeSingle<Booking>();

    if (bookingError) {
      console.error('Payment init booking lookup error:', bookingError.message);
      return NextResponse.json({ success: false, error: 'Could not load the reservation.' }, { status: 500 });
    }
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Reservation not found.' }, { status: 404 });
    }

    if (booking.is_deleted) {
      return NextResponse.json({ success: false, error: 'This reservation is no longer active.' }, { status: 409 });
    }
    if (['cancelled', 'refunded'].includes(String(booking.booking_status))) {
      return NextResponse.json({ success: false, error: 'This reservation has been cancelled.' }, { status: 409 });
    }

    // Ownership: either a signed-in customer who owns the row, or the booking
    // reference *and* the matching email address.
    const authHeader = req.headers.get('authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const authClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder_key_for_development',
    );
    const { data: bearerUser } = bearer ? await authClient.auth.getUser(bearer) : { data: { user: null } };
    const serverAuth = await createSupabaseServerClient();
    const {
      data: { user: cookieUser },
    } = await serverAuth.auth.getUser();
    const userId = cookieUser?.id || bearerUser.user?.id || null;

    const ownsBooking = !!userId && !!booking.user_id && booking.user_id === userId;
    const knowsBooking = !!email && String(booking.email || '').toLowerCase() === email;

    if (!ownsBooking && !knowsBooking) {
      return NextResponse.json(
        { success: false, error: 'Use the email address the booking was made with, or sign in to your account.' },
        { status: 403 },
      );
    }

    const provider = getPaymentProvider(providerId);
    if (!provider) {
      return NextResponse.json(
        {
          success: false,
          error: 'Choose a payment method.',
          providers: listPaymentProviders().map(({ id, label, currencies, configured }) => ({ id, label, currencies, configured })),
        },
        { status: 400 },
      );
    }

    const currency = (CURRENCIES.includes(String(booking.currency).toUpperCase())
      ? String(booking.currency).toUpperCase()
      : 'USD') as PaymentCurrency;

    if (!(provider.currencies as string[]).includes(currency)) {
      return NextResponse.json(
        { success: false, error: `${provider.label} cannot settle ${currency} payments.` },
        { status: 400 },
      );
    }

    const total = Number(booking.total_price ?? booking.total_amount ?? 0);
    const amountPaid = Number(booking.amount_paid || 0);
    const balance = Math.max(0, Number((total - amountPaid).toFixed(2)));

    if (balance <= 0) {
      return NextResponse.json({ success: false, error: 'This reservation has no outstanding balance.' }, { status: 409 });
    }

    /*
     * A deposit is never guessed. It must either be set on the reservation by
     * the quotation, or come from an explicitly configured DEPOSIT_PERCENT.
     */
    const configuredDeposit = Number(booking.deposit_amount || 0);
    const depositPercentRaw = Number(process.env.DEPOSIT_PERCENT || 0);
    const depositPercent =
      Number.isFinite(depositPercentRaw) && depositPercentRaw > 0 && depositPercentRaw <= 100
        ? depositPercentRaw
        : 0;

    let depositAmount = configuredDeposit;
    if (depositAmount <= 0 && depositPercent > 0) {
      depositAmount = Number(((total * depositPercent) / 100).toFixed(2));
    }

    if (purpose === 'deposit' && depositAmount <= 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            'No deposit has been set on this reservation yet. Pay the full balance, or ask us to confirm your deposit amount.',
        },
        { status: 409 },
      );
    }

    const amount = purpose === 'deposit' ? Math.min(depositAmount, balance) : balance;
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ success: false, error: 'Nothing to pay.' }, { status: 400 });
    }

    if (!provider.isConfigured()) {
      // Honest state: the gateway has no credentials yet. No payment row is
      // created because no money can move.
      return NextResponse.json({
        success: true,
        configured: false,
        provider: provider.id,
        methods: listPaymentProviders().map(({ id, label, currencies, configured }) => ({ id, label, currencies, configured })),
        requestedAmount: amount,
        currency,
        message:
          'Online card and mobile-money payment is being activated. Our team will send you a secure payment link and a proforma invoice by email.',
        contactEmail: BOOKING_EMAIL,
      });
    }

    // Cheap duplicate guard: one in-flight payment per booking/purpose/provider.
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: inFlight } = await admin
      .from('payments')
      .select('id, receipt_number, status, created_at, provider_reference')
      .eq('booking_id', booking.id as number)
      .eq('provider', provider.id)
      .eq('status', 'pending')
      .gte('created_at', fifteenMinutesAgo)
      .maybeSingle();

    if (inFlight) {
      return NextResponse.json({
        success: true,
        duplicate: true,
        configured: true,
        provider: provider.id,
        payment: inFlight,
        message: 'A payment for this reservation is already in progress. Complete it, or wait 15 minutes and try again.',
      });
    }

    const idempotencyKey = `${bookingRef}:${purpose}:${provider.id}:${Math.floor(Date.now() / 600000)}`.toUpperCase();

    const { data: paymentRow, error: paymentError } = await admin
      .from('payments')
      .insert({
        booking_id: booking.id,
        receipt_number: receiptNumber(bookingRef),
        amount,
        currency,
        method: methodFor(provider.id),
        status: 'pending',
        provider: provider.id,
        idempotency_key: idempotencyKey,
        notes: `Customer-initiated ${purpose} payment via ${provider.label}`,
      })
      .select()
      .maybeSingle();

    if (paymentError) {
      if (paymentError.code === '23505') {
        return NextResponse.json({
          success: true,
          duplicate: true,
          configured: true,
          provider: provider.id,
          message: 'A payment for this reservation is already in progress. Please complete it or contact us.',
        });
      }
      console.error('Payment row insert error:', paymentError.message, paymentError.details);
      return NextResponse.json({ success: false, error: 'Could not start the payment.' }, { status: 500 });
    }

    const base = (process.env.NEXT_PUBLIC_SITE_URL || SITE_URL || '').replace(/\/$/, '');
    const result = await provider.initiate({
      bookingRef,
      amount,
      currency,
      description: `${booking.safari_name || 'Bahari Asili Safaris'} — ${bookingRef}`,
      customerEmail: String(booking.email || email),
      customerName: `${booking.first_name || ''} ${booking.last_name || ''}`.trim() || 'Guest',
      customerPhone: (booking.whatsapp as string) || null,
      returnUrl: `${base}/booking/complete?ref=${encodeURIComponent(bookingRef)}`,
      cancelUrl: `${base}/booking/complete?ref=${encodeURIComponent(bookingRef)}&status=cancelled`,
      idempotencyKey,
    });

    if (!result.ok) {
      await admin
        .from('payments')
        .update({ status: 'failed', notes: `Provider initiation failed: ${result.error || 'unknown'}` })
        .eq('id', paymentRow.id);

      return NextResponse.json(
        { success: false, error: result.error || 'The payment provider did not accept the request.', provider: provider.id },
        { status: 502 },
      );
    }

    await admin
      .from('payments')
      .update({
        provider_reference: result.providerReference || null,
        notes: `Customer-initiated ${purpose} payment via ${provider.label} (${webhookUrl(provider.id)})`,
      })
      .eq('id', paymentRow.id);

    return NextResponse.json({
      success: true,
      configured: true,
      provider: provider.id,
      payment: { ...paymentRow, provider_reference: result.providerReference || null },
      redirectUrl: result.redirectUrl || null,
      instructions: result.instructions || null,
      amount,
      currency,
    });
  } catch (err) {
    console.error('Payment init route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
