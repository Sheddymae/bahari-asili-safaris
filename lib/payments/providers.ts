import { SITE_URL } from '@/lib/site';
import {
  notConfigured,
  type PaymentInitInput,
  type PaymentInitResult,
  type PaymentProvider,
  type PaymentProviderId,
  type VerificationResult,
  type WebhookRequest,
  type WebhookVerification,
} from './types';
import { header, safeEqual, sha256Hex } from './webhook';

/**
 * Payment provider registry.
 *
 * Each adapter is written against the provider's documented public API. None of
 * them are enabled until the matching environment variables exist, and an
 * unconfigured adapter always returns an explicit `not_configured` result
 * instead of a fake success. Secret keys are read from `process.env` on the
 * server only — nothing here is safe to import from a client component.
 */

function env(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : undefined;
}

function missingOf(...names: string[]): string[] {
  return names.filter((name) => !env(name));
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function num(value: unknown): number | undefined {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function siteBase(): string {
  return (env('NEXT_PUBLIC_SITE_URL') || SITE_URL || '').replace(/\/$/, '');
}

/** `https://host/api/payments/webhook/<provider>` */
export function webhookUrl(provider: PaymentProviderId): string {
  return `${siteBase()}/api/payments/webhook/${provider}`;
}

// ---------------------------------------------------------------------------
// Pesapal (v3 API)
// ---------------------------------------------------------------------------

const PESAPAL_BASE = () =>
  env('PESAPAL_ENV') === 'live'
    ? 'https://pay.pesapal.com/v3'
    : 'https://cybqa.pesapal.com/pesapalv3';

async function pesapalToken(): Promise<string | undefined> {
  const key = env('PESAPAL_CONSUMER_KEY');
  const secret = env('PESAPAL_CONSUMER_SECRET');
  if (!key || !secret) return undefined;
  const response = await fetch(`${PESAPAL_BASE()}/api/Auth/RequestToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ consumer_key: key, consumer_secret: secret }),
    cache: 'no-store',
  });
  const json = await readJson(response);
  return str(json.token);
}

const pesapal: PaymentProvider = {
  id: 'pesapal',
  label: 'Pesapal',
  currencies: ['KES', 'USD'],
  requiredEnv: ['PESAPAL_CONSUMER_KEY', 'PESAPAL_CONSUMER_SECRET', 'PESAPAL_IPN_ID'],
  isConfigured() {
    return this.missingEnv().length === 0;
  },
  missingEnv() {
    return missingOf(...this.requiredEnv);
  },
  async initiate(input: PaymentInitInput): Promise<PaymentInitResult> {
    const missing = this.missingEnv();
    if (missing.length) return notConfigured('pesapal', missing);

    const token = await pesapalToken();
    if (!token) return notConfigured('pesapal', ['PESAPAL_CONSUMER_KEY', 'PESAPAL_CONSUMER_SECRET'], 'Pesapal authentication failed.');

    const response = await fetch(`${PESAPAL_BASE()}/api/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        id: input.idempotencyKey,
        currency: input.currency,
        amount: Number(input.amount.toFixed(2)),
        description: input.description,
        callback_url: `${siteBase()}/booking/complete?ref=${encodeURIComponent(input.bookingRef)}`,
        notification_id: env('PESAPAL_IPN_ID'),
        billing_address: {
          email_address: input.customerEmail,
          phone_number: input.customerPhone || undefined,
          first_name: input.customerName.split(' ')[0],
          last_name: input.customerName.split(' ').slice(1).join(' ') || undefined,
        },
      }),
      cache: 'no-store',
    });
    const json = await readJson(response);
    const redirectUrl = str(json.redirect_url);
    if (!response.ok || !redirectUrl) {
      return {
        ok: false,
        provider: 'pesapal',
        error: str(json.error) || str(json.message) || 'Pesapal rejected the payment request.',
      };
    }
    return {
      ok: true,
      provider: 'pesapal',
      redirectUrl,
      providerReference: str(json.order_tracking_id),
      internalReference: str(json.merchant_reference),
    };
  },
  async verify(reference: string): Promise<VerificationResult> {
    const token = await pesapalToken();
    if (!token) return { outcome: 'not_configured', provider: 'pesapal' };
    const response = await fetch(
      `${PESAPAL_BASE()}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, cache: 'no-store' },
    );
    const json = await readJson(response);
    const description = (str(json.payment_status_description) || '').toLowerCase();
    const outcome =
      description === 'completed'
        ? 'paid'
        : description === 'failed'
          ? 'failed'
          : description === 'reversed'
            ? 'refunded'
            : description === 'invalid'
              ? 'failed'
              : 'pending';
    return {
      outcome,
      provider: 'pesapal',
      providerReference: reference,
      amount: num(json.amount),
      currency: str(json.currency),
      method: 'Card',
      raw: json,
    };
  },
  verifyWebhook(request: WebhookRequest): WebhookVerification {
    // Pesapal's IPN is an unauthenticated GET. The protocol has no signature,
    // so the payload is only ever a hint: the route must call `verify()` before
    // crediting anything.
    let url: URL;
    try {
      url = new URL(request.url);
    } catch {
      return { signatureValid: false, reason: 'Malformed callback URL.' };
    }
    const trackingId = url.searchParams.get('OrderTrackingId');
    if (!trackingId) {
      return { signatureValid: false, reason: 'Missing OrderTrackingId.' };
    }
    return {
      signatureValid: true,
      requiresServerVerification: true,
      eventId: `pesapal:${trackingId}:${url.searchParams.get('OrderNotificationType') || 'ipn'}`,
      eventType: url.searchParams.get('OrderNotificationType') || 'IPN',
      // `reference` must be the tracking id: that is what GetTransactionStatus
      // needs and what we stored as the payment's provider reference.
      reference: trackingId,
      reason: 'Pesapal IPN is unsigned; confirmation requires GetTransactionStatus.',
    };
  },
};

// ---------------------------------------------------------------------------
// Flutterwave
// ---------------------------------------------------------------------------

const flutterwave: PaymentProvider = {
  id: 'flutterwave',
  label: 'Flutterwave',
  currencies: ['KES', 'USD', 'EUR', 'GBP'],
  requiredEnv: ['FLUTTERWAVE_SECRET_KEY', 'FLUTTERWAVE_WEBHOOK_SECRET'],
  isConfigured() {
    return this.missingEnv().length === 0;
  },
  missingEnv() {
    return missingOf(...this.requiredEnv);
  },
  async initiate(input: PaymentInitInput): Promise<PaymentInitResult> {
    const missing = this.missingEnv();
    if (missing.length) return notConfigured('flutterwave', missing);
    const response = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env('FLUTTERWAVE_SECRET_KEY')}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        tx_ref: input.idempotencyKey,
        amount: Number(input.amount.toFixed(2)),
        currency: input.currency,
        redirect_url: `${siteBase()}/booking/complete?ref=${encodeURIComponent(input.bookingRef)}`,
        payment_options: 'card,mobilemoney,ussd',
        customer: {
          email: input.customerEmail,
          name: input.customerName,
          phonenumber: input.customerPhone || undefined,
        },
        customizations: {
          title: 'Bahari Asili Safaris',
          description: input.description,
        },
      }),
      cache: 'no-store',
    });
    const json = await readJson(response);
    const data = asRecord(json.data);
    const link = str(data.link);
    if (json.status !== 'success' || !link) {
      return {
        ok: false,
        provider: 'flutterwave',
        error: str(json.message) || 'Flutterwave rejected the payment request.',
      };
    }
    return { ok: true, provider: 'flutterwave', redirectUrl: link, providerReference: input.idempotencyKey };
  },
  async verify(reference: string): Promise<VerificationResult> {
    const secret = env('FLUTTERWAVE_SECRET_KEY');
    if (!secret) return { outcome: 'not_configured', provider: 'flutterwave' };
    const response = await fetch(
      `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(reference)}/verify`,
      { headers: { Authorization: `Bearer ${secret}`, Accept: 'application/json' }, cache: 'no-store' },
    );
    const json = await readJson(response);
    const data = asRecord(json.data);
    const status = (str(data.status) || '').toLowerCase();
    return {
      outcome:
        status === 'successful'
          ? 'paid'
          : status === 'failed'
            ? 'failed'
            : status === 'cancelled'
              ? 'cancelled'
              : 'pending',
      provider: 'flutterwave',
      providerReference: str(data.tx_ref) || reference,
      amount: num(data.amount),
      currency: str(data.currency),
      method: 'Card',
      raw: json,
    };
  },
  verifyWebhook(request: WebhookRequest): WebhookVerification {
    const secret = env('FLUTTERWAVE_WEBHOOK_SECRET');
    const signature = header(request.headers, 'verif-hash');
    const signatureValid = !!secret && safeEqual(signature, secret);
    let body: Record<string, unknown> = {};
    try {
      body = asRecord(JSON.parse(request.rawBody));
    } catch {
      /* handled below */
    }
    const data = asRecord(body.data);
    const id = num(data.id);
    return {
      signatureValid,
      eventId: id != null ? `flutterwave:${id}` : `flutterwave:${sha256Hex(request.rawBody).slice(0, 32)}`,
      eventType: str(body.event) || 'charge.completed',
      reference: str(data.tx_ref),
      reason: signatureValid ? undefined : 'Missing or invalid verif-hash.',
    };
  },
};

// ---------------------------------------------------------------------------
// M-Pesa (Safaricom Daraja)
// ---------------------------------------------------------------------------

function mpesaBase(): string {
  return env('MPESA_ENV') === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';
}

function mpesaTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

async function mpesaToken(): Promise<string | undefined> {
  const key = env('MPESA_CONSUMER_KEY');
  const secret = env('MPESA_CONSUMER_SECRET');
  if (!key || !secret) return undefined;
  const basic = Buffer.from(`${key}:${secret}`).toString('base64');
  const response = await fetch(`${mpesaBase()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${basic}`, Accept: 'application/json' },
    cache: 'no-store',
  });
  const json = await readJson(response);
  return str(json.access_token);
}

function normaliseKenyanPhone(phone: string | null | undefined): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return undefined;
}

const mpesa: PaymentProvider = {
  id: 'mpesa',
  label: 'M-Pesa',
  currencies: ['KES'],
  requiredEnv: ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'MPESA_CALLBACK_SECRET'],
  isConfigured() {
    return this.missingEnv().length === 0;
  },
  missingEnv() {
    return missingOf(...this.requiredEnv);
  },
  async initiate(input: PaymentInitInput): Promise<PaymentInitResult> {
    const missing = this.missingEnv();
    if (missing.length) return notConfigured('mpesa', missing);
    if (input.currency !== 'KES') {
      return { ok: false, provider: 'mpesa', error: 'M-Pesa can only settle KES payments.' };
    }
    const phone = normaliseKenyanPhone(input.customerPhone);
    if (!phone) {
      return { ok: false, provider: 'mpesa', error: 'A valid Kenyan phone number is required for M-Pesa.' };
    }
    const token = await mpesaToken();
    if (!token) return notConfigured('mpesa', ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET'], 'M-Pesa authentication failed.');

    const timestamp = mpesaTimestamp();
    const shortcode = env('MPESA_SHORTCODE') as string;
    const password = Buffer.from(`${shortcode}${env('MPESA_PASSKEY')}${timestamp}`).toString('base64');
    const secretToken = encodeURIComponent(env('MPESA_CALLBACK_SECRET') as string);

    const response = await fetch(`${mpesaBase()}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: env('MPESA_TRANSACTION_TYPE') || 'CustomerPayBillOnline',
        Amount: Math.max(1, Math.round(input.amount)),
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: `${webhookUrl('mpesa')}?token=${secretToken}`,
        AccountReference: input.bookingRef,
        TransactionDesc: input.description.slice(0, 100),
      }),
      cache: 'no-store',
    });
    const json = await readJson(response);
    const checkoutId = str(json.CheckoutRequestID);
    if (!checkoutId) {
      return {
        ok: false,
        provider: 'mpesa',
        error: str(json.errorMessage) || str(json.ResponseDescription) || 'M-Pesa rejected the STK push.',
      };
    }
    return {
      ok: true,
      provider: 'mpesa',
      providerReference: checkoutId,
      instructions: str(json.CustomerMessage) || 'Check your phone and enter your M-Pesa PIN to authorise the payment.',
    };
  },
  async verify(reference: string): Promise<VerificationResult> {
    const missing = this.missingEnv();
    if (missing.length) return { outcome: 'not_configured', provider: 'mpesa' };
    const token = await mpesaToken();
    if (!token) return { outcome: 'not_configured', provider: 'mpesa' };
    const timestamp = mpesaTimestamp();
    const shortcode = env('MPESA_SHORTCODE') as string;
    const password = Buffer.from(`${shortcode}${env('MPESA_PASSKEY')}${timestamp}`).toString('base64');
    const response = await fetch(`${mpesaBase()}/mpesa/stkpushquery/v1/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ BusinessShortCode: shortcode, Password: password, Timestamp: timestamp, CheckoutRequestID: reference }),
      cache: 'no-store',
    });
    const json = await readJson(response);
    const resultCode = str(json.ResultCode);
    return {
      outcome: resultCode === '0' ? 'paid' : resultCode ? 'failed' : 'pending',
      provider: 'mpesa',
      providerReference: reference,
      method: 'M-Pesa',
      raw: json,
      error: resultCode && resultCode !== '0' ? str(json.ResultDesc) : undefined,
    };
  },
  verifyWebhook(request: WebhookRequest): WebhookVerification {
    const secret = env('MPESA_CALLBACK_SECRET');
    let tokenFromUrl: string | null = null;
    try {
      tokenFromUrl = new URL(request.url).searchParams.get('token');
    } catch {
      tokenFromUrl = null;
    }
    const provided = tokenFromUrl || header(request.headers, 'x-callback-token');
    const signatureValid = !!secret && safeEqual(provided, secret);

    let body: Record<string, unknown> = {};
    try {
      body = asRecord(JSON.parse(request.rawBody));
    } catch {
      /* handled below */
    }
    const stk = asRecord(asRecord(body.Body).stkCallback);
    const checkoutId = str(stk.CheckoutRequestID);
    return {
      signatureValid,
      requiresServerVerification: true,
      eventId: checkoutId ? `mpesa:${checkoutId}:${str(stk.ResultCode) || 'callback'}` : `mpesa:${sha256Hex(request.rawBody).slice(0, 32)}`,
      eventType: 'stk.callback',
      reference: checkoutId,
      reason: signatureValid ? 'Daraja callbacks carry no signature; STK query confirmation required.' : 'Invalid callback token.',
    };
  },
};

// ---------------------------------------------------------------------------
// PayPal
// ---------------------------------------------------------------------------

function paypalBase(): string {
  return env('PAYPAL_ENV') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
}

async function paypalToken(): Promise<string | undefined> {
  const clientId = env('PAYPAL_CLIENT_ID');
  const secret = env('PAYPAL_CLIENT_SECRET');
  if (!clientId || !secret) return undefined;
  const basic = Buffer.from(`${clientId}:${secret}`).toString('base64');
  const response = await fetch(`${paypalBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
    cache: 'no-store',
  });
  const json = await readJson(response);
  return str(json.access_token);
}

const paypal: PaymentProvider = {
  id: 'paypal',
  label: 'PayPal',
  currencies: ['USD', 'EUR', 'GBP'],
  requiredEnv: ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_WEBHOOK_ID'],
  isConfigured() {
    return this.missingEnv().length === 0;
  },
  missingEnv() {
    return missingOf(...this.requiredEnv);
  },
  async initiate(input: PaymentInitInput): Promise<PaymentInitResult> {
    const missing = this.missingEnv();
    if (missing.length) return notConfigured('paypal', missing);
    const token = await paypalToken();
    if (!token) return notConfigured('paypal', ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET'], 'PayPal authentication failed.');
    const response = await fetch(`${paypalBase()}/v2/checkout/orders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: input.bookingRef,
            description: input.description.slice(0, 127),
            amount: { currency_code: input.currency, value: input.amount.toFixed(2) },
          },
        ],
        application_context: {
          brand_name: 'Bahari Asili Safaris',
          user_action: 'PAY_NOW',
          return_url: input.returnUrl,
          cancel_url: input.cancelUrl,
        },
      }),
      cache: 'no-store',
    });
    const json = await readJson(response);
    const links = Array.isArray(json.links) ? (json.links as Array<Record<string, unknown>>) : [];
    const approve = links.find((link) => link.rel === 'approve' || link.rel === 'payer-action');
    const redirectUrl = str(approve?.href);
    if (!redirectUrl) {
      return {
        ok: false,
        provider: 'paypal',
        error: str(json.message) || 'PayPal rejected the order request.',
      };
    }
    return { ok: true, provider: 'paypal', redirectUrl, providerReference: str(json.id) };
  },
  async verify(reference: string): Promise<VerificationResult> {
    const token = await paypalToken();
    if (!token) return { outcome: 'not_configured', provider: 'paypal' };
    const response = await fetch(`${paypalBase()}/v2/checkout/orders/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    const json = await readJson(response);
    const status = (str(json.status) || '').toUpperCase();
    const unit = asRecord((Array.isArray(json.purchase_units) ? json.purchase_units[0] : {}) as unknown);
    const amount = asRecord(unit.amount);
    const outcome =
      status === 'COMPLETED'
        ? 'paid'
        : status === 'APPROVED'
          ? 'pending'
          : status === 'VOIDED'
            ? 'cancelled'
            : 'pending';
    return {
      outcome,
      provider: 'paypal',
      providerReference: reference,
      amount: num(amount.value),
      currency: str(amount.currency_code),
      method: 'PayPal',
      raw: json,
    };
  },
  verifyWebhook(request: WebhookRequest): WebhookVerification {
    const webhookId = env('PAYPAL_WEBHOOK_ID');
    let body: Record<string, unknown> = {};
    try {
      body = asRecord(JSON.parse(request.rawBody));
    } catch {
      /* handled below */
    }
    const resource = asRecord(body.resource);
    return {
      // PayPal signature verification is a server-to-server call that the route
      // performs through `verify()`; the webhook id must at least be configured.
      signatureValid: !!webhookId && !!header(request.headers, 'paypal-transmission-sig'),
      requiresServerVerification: true,
      eventId: str(body.id) || `paypal:${sha256Hex(request.rawBody).slice(0, 32)}`,
      eventType: str(body.event_type),
      reference: str(resource.id) || str(resource.supplementary_data && asRecord(resource.supplementary_data).related_ids && asRecord(asRecord(resource.supplementary_data).related_ids).order_id),
      reason: 'PayPal webhooks must be confirmed with the Orders API before crediting.',
    };
  },
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

const PROVIDERS: Record<PaymentProviderId, PaymentProvider> = {
  pesapal,
  flutterwave,
  mpesa,
  paypal,
};

export function listPaymentProviders(): Array<{
  id: PaymentProviderId;
  label: string;
  currencies: string[];
  configured: boolean;
  missingEnv: string[];
}> {
  return Object.values(PROVIDERS).map((provider) => ({
    id: provider.id,
    label: provider.label,
    currencies: provider.currencies,
    configured: provider.isConfigured(),
    missingEnv: provider.missingEnv(),
  }));
}

export function getPaymentProvider(id: string): PaymentProvider | null {
  // `in` would also match inherited keys such as `constructor`, so check own
  // properties only.
  if (!Object.prototype.hasOwnProperty.call(PROVIDERS, id)) return null;
  return PROVIDERS[id as PaymentProviderId];
}

/** Providers that could settle this amount today. Empty until credentials exist. */
export function configuredProvidersFor(currency: string): PaymentProvider[] {
  return Object.values(PROVIDERS).filter(
    (provider) => provider.isConfigured() && (provider.currencies as string[]).includes(currency),
  );
}

export type { PaymentProvider, PaymentProviderId };
