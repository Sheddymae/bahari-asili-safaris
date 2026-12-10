import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getPaymentProvider } from '@/lib/payments/providers';
import { creditBooking, advanceAfterPayment } from '@/lib/reservation-ledger';
import { dispatchNotification } from '@/lib/notifications';
import type { Booking } from '@/lib/supabase';

type RouteContext = { params: Promise<{ provider: string }> };

/**
 * Payment webhook / IPN receiver.
 *
 * Order of operations is deliberate:
 *   1. verify the transport (signature or shared secret) — reject unverified,
 *   2. record the event with a unique (provider, event_id) so a replayed
 *      callback is a no-op,
 *   3. confirm with the provider's API — never trust the payload,
 *   4. credit the reservation exactly once.
 *
 * A payment never sets `confirmed` on its own.
 */

export async function POST(req: NextRequest, context: RouteContext) {
  return handle(req, context, 'POST');
}

// Pesapal's IPN arrives as a GET.
export async function GET(req: NextRequest, context: RouteContext) {
  return handle(req, context, 'GET');
}

async function handle(req: NextRequest, context: RouteContext, verb: 'GET' | 'POST') {
  const { provider: providerId } = await context.params;
  const provider = getPaymentProvider(providerId);

  if (!provider) {
    return NextResponse.json({ success: false, error: 'Unknown payment provider.' }, { status: 404 });
  }

  let admin: ReturnType<typeof getSupabaseAdmin>;
  try {
    admin = getSupabaseAdmin();
  } catch (err) {
    console.error('Payment webhook: Supabase admin unavailable:', err);
    return NextResponse.json({ success: false, error: 'Unavailable.' }, { status: 500 });
  }

  const rawBody = verb === 'POST' ? await req.text().catch(() => '') : '';
  const headers: Record<string, string | undefined> = {};
  req.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const verification = provider.verifyWebhook({ rawBody, headers, url: req.url });

  // Always keep a record of what arrived, even when it is unverified.
  const eventId = verification.eventId || `unknown:${Date.now()}`;
  const { data: eventRow, error: insertError } = await admin
    .from('payment_events')
    .insert({
      provider: provider.id,
      event_id: eventId,
      event_type: verification.eventType || null,
      booking_ref: verification.reference || null,
      signature_valid: verification.signatureValid,
      processed: false,
      payload: safeJson(rawBody) as Record<string, unknown>,
      error: verification.signatureValid ? null : verification.reason || 'Signature invalid',
    })
    .select()
    .maybeSingle();

  let eventRowId: number | null = (eventRow as { id?: number } | null)?.id ?? null;

  if (insertError) {
    if (insertError.code === '23505') {
      /*
       * The provider re-sent a callback we have already seen. That is a no-op
       * only if we finished processing it. If the first attempt failed (say the
       * provider's status API was down), the retry must be allowed to finish the
       * job — otherwise a confirmed payment could be lost until an admin keys it
       * in by hand.
       */
      const { data: existing } = await admin
        .from('payment_events')
        .select('id, processed')
        .eq('provider', provider.id)
        .eq('event_id', eventId)
        .maybeSingle<{ id: number; processed: boolean }>();

      if (existing?.processed) {
        return NextResponse.json({ success: true, duplicate: true }, { status: 200 });
      }

      eventRowId = existing?.id ?? null;
      if (eventRowId != null) {
        await admin
          .from('payment_events')
          .update({
            signature_valid: verification.signatureValid,
            error: verification.signatureValid ? null : verification.reason || 'Signature invalid',
          })
          .eq('id', eventRowId);
      }
    } else {
      console.error('payment_events insert error:', insertError.message, insertError.details);
    }
  }

  if (!verification.signatureValid) {
    console.warn(`${provider.id} webhook rejected: ${verification.reason || 'signature invalid'}`);
    return NextResponse.json({ success: false, error: 'Invalid signature.' }, { status: 400 });
  }

  async function finish(ok: boolean, message: string, extra: Record<string, unknown> = {}) {
    if (eventRowId != null) {
      await admin
        .from('payment_events')
        .update({ processed: ok, error: ok ? null : message })
        .eq('id', eventRowId);
    }
    return NextResponse.json({ success: true, message, ...extra }, { status: 200 });
  }

  try {
    if (!verification.reference) {
      return finish(false, 'Callback carried no transaction reference.');
    }

    // Step 3: confirm with the provider. Pesapal, M-Pesa and PayPal all require
    // this; Flutterwave webhooks are signature-authenticated but verifying is
    // still safer and idempotent.
    const confirmed = await provider.verify(verification.reference);

    if (confirmed.outcome === 'not_configured') {
      return finish(false, 'Provider is not configured; nothing credited.');
    }
    if (confirmed.outcome !== 'paid') {
      return finish(false, `Provider reports "${confirmed.outcome}". Nothing credited.`, {
        outcome: confirmed.outcome,
      });
    }

    // Step 3b: locate our payment row.
    const { data: payment } = await admin
      .from('payments')
      .select('*')
      .or(
        [
          `provider_reference.eq.${escapeFilter(verification.reference)}`,
          `idempotency_key.eq.${escapeFilter(verification.reference)}`,
        ].join(','),
      )
      .eq('provider', provider.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!payment) {
      return finish(false, 'Verified, but no matching payment record exists.');
    }

    if (confirmed.amount != null && Number(confirmed.amount) > 0) {
      const expected = Number(payment.amount);
      const rounded = Number(Number(confirmed.amount).toFixed(2));
      if (Number.isFinite(expected) && Math.abs(rounded - expected) > 0.02) {
        if (eventRowId != null) {
          await admin.from('payment_events').update({ payment_id: payment.id }).eq('id', eventRowId);
        }
        return finish(false, `Amount mismatch: expected ${expected}, provider reported ${rounded}.`);
      }
    }

    if (payment.status === 'received') {
      return finish(true, 'Already credited (idempotent no-op).', { paymentId: payment.id });
    }

    // Step 4: credit exactly once.
    const { data: updatedPayment, error: paymentUpdateError } = await admin
      .from('payments')
      .update({
        status: 'received',
        verified_at: new Date().toISOString(),
        provider_reference: confirmed.providerReference || payment.provider_reference || verification.reference,
        method: confirmed.method || payment.method,
        reference: payment.reference || verification.reference,
      })
      .eq('id', payment.id)
      .eq('status', 'pending')
      .select()
      .maybeSingle();

    if (paymentUpdateError) {
      return finish(false, `Could not mark the payment received: ${paymentUpdateError.message}`);
    }
    if (!updatedPayment) {
      // Another invocation won the race; treat as idempotent.
      return finish(true, 'Already credited by a concurrent callback.', { paymentId: payment.id });
    }

    const { data: booking } = await admin
      .from('bookings')
      .select('*')
      .eq('id', payment.booking_id)
      .maybeSingle<Booking>();

    if (!booking) {
      return finish(false, 'Payment credited but the reservation is missing.');
    }

    const credited = await creditBooking(admin, booking, Number(payment.amount));
    if (!credited) {
      return finish(false, 'Payment credited but the reservation totals could not be updated.');
    }

    const advance = await advanceAfterPayment(admin, credited);

    if (eventRowId != null) {
      await admin.from('payment_events').update({ payment_id: payment.id }).eq('id', eventRowId);
    }

    // Tell the customer their money arrived. This is a payment confirmation,
    // not a booking confirmation.
    dispatchNotification({ template: 'payment_received', booking: credited, channel: 'email' }).catch(() => undefined);

    return finish(true, 'Payment verified and credited.', {
      paymentId: payment.id,
      bookingStatus: advance.status || credited.booking_status,
    });
  } catch (err) {
    console.error('Payment webhook processing error:', err);
    return finish(false, err instanceof Error ? err.message : 'Unexpected error.');
  }
}

function safeJson(raw: string): unknown {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return { raw: raw.slice(0, 2000) };
  }
}

/** PostgREST `or=` filters treat these characters specially. */
function escapeFilter(value: string): string {
  return value.replace(/[(),]/g, '');
}
