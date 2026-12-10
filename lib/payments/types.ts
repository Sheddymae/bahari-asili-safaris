/**
 * Gateway-independent payment contracts.
 *
 * No provider is hardcoded anywhere else in the app. A route asks the
 * registry for a provider by id and calls this interface. Adapters that have
 * no credentials yet return `not_configured` — they never pretend to succeed.
 */

export type PaymentProviderId = 'pesapal' | 'flutterwave' | 'mpesa' | 'paypal';

export type PaymentCurrency = 'USD' | 'KES' | 'EUR' | 'GBP';

export interface PaymentInitInput {
  /** Booking reference, e.g. BA-20261210-AB12. */
  bookingRef: string;
  /** Server-computed amount. Never taken from the browser. */
  amount: number;
  currency: PaymentCurrency;
  description: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string | null;
  /** Where the provider should send the customer after payment. */
  returnUrl: string;
  cancelUrl: string;
  /** Stable key so a retried request cannot create a second charge. */
  idempotencyKey: string;
}

export interface PaymentInitResult {
  ok: boolean;
  provider: PaymentProviderId;
  /** Our own payment row id / reference. */
  internalReference?: string;
  /** Provider-side transaction reference, when the provider returns one. */
  providerReference?: string;
  /** Hosted checkout URL to redirect the customer to. */
  redirectUrl?: string;
  /** Provider instructions (e.g. M-Pesa STK push prompt). */
  instructions?: string;
  /** Present when the provider is not configured or the call failed. */
  error?: string;
  missingEnv?: string[];
}

export type VerificationOutcome =
  | 'paid'
  | 'pending'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'not_configured'
  | 'unknown';

export interface VerificationResult {
  outcome: VerificationOutcome;
  provider: PaymentProviderId;
  providerReference?: string;
  amount?: number;
  currency?: string;
  method?: 'Card' | 'Bank' | 'Link' | 'M-Pesa' | 'PayPal' | 'Cash';
  raw?: unknown;
  error?: string;
}

export interface WebhookRequest {
  rawBody: string;
  headers: Record<string, string | undefined>;
  url: string;
}

export interface WebhookVerification {
  /** False when the signature / shared secret does not match. */
  signatureValid: boolean;
  /** Stable provider event id used for replay protection. */
  eventId?: string;
  eventType?: string;
  reference?: string;
  /** Some providers (e.g. Pesapal) require a follow-up API call. */
  requiresServerVerification?: boolean;
  reason?: string;
}

export interface PaymentProvider {
  id: PaymentProviderId;
  label: string;
  /** Currencies the provider can actually settle. */
  currencies: PaymentCurrency[];
  /** Environment variables that must be present before the adapter works. */
  requiredEnv: string[];
  isConfigured(): boolean;
  missingEnv(): string[];
  initiate(input: PaymentInitInput): Promise<PaymentInitResult>;
  verify(reference: string): Promise<VerificationResult>;
  verifyWebhook(request: WebhookRequest): WebhookVerification;
}

/** Small helper every adapter uses so the "not configured" shape is identical. */
export function notConfigured(
  provider: PaymentProviderId,
  missing: string[],
  extra?: string,
): PaymentInitResult {
  return {
    ok: false,
    provider,
    error: extra || 'This payment method is not enabled yet.',
    missingEnv: missing,
  };
}
