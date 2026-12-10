'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CreditCard, Download, FileText } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { bookingFlowCopy } from '@/lib/booking-flow-i18n';
import { isReservationStatus } from '@/lib/reservation-status';
import { Button } from '@/components/ui/Button';

interface ReservationView {
  booking_ref: string;
  status: string;
  payment_status: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  arrival_date: string | null;
  travel_end_date: string | null;
  adults: number | null;
  children: number | null;
  currency: string;
  total_price: number | null;
  amount_paid: number;
  balance_due: number | null;
  invoice_url: string | null;
}

interface DocumentRow {
  id: string | number;
  type: string;
  title: string | null;
  pdf_url: string | null;
  created_at: string;
}

const intlLocales: Record<string, string> = {
  en: 'en-KE',
  it: 'it-IT',
  fr: 'fr-FR',
  es: 'es-ES',
  de: 'de-DE',
  ar: 'ar',
  zh: 'zh-CN',
  sw: 'sw-KE',
};

function money(value: number | null, currency: string, locale: string): string {
  if (value === null || Number.isNaN(value)) return '—';
  const code = /^[A-Z]{3}$/.test(currency) ? currency : 'USD';
  try {
    return new Intl.NumberFormat(intlLocales[locale] || intlLocales.en, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${code} ${Math.round(value)}`;
  }
}

export default function ReservationLookup({
  initialRef,
  initialEmail,
  paymentStatus,
}: {
  initialRef: string;
  initialEmail: string;
  paymentStatus: string;
}) {
  const { t, locale } = useLanguage();
  const copy = bookingFlowCopy[locale] ?? bookingFlowCopy.en;

  const [reference, setReference] = useState(initialRef);
  const [email, setEmail] = useState(initialEmail);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    initialRef && initialEmail ? 'loading' : 'idle',
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [reservation, setReservation] = useState<ReservationView | null>(null);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [payState, setPayState] = useState<'idle' | 'loading' | 'message' | 'error'>('idle');
  const [payMessage, setPayMessage] = useState('');

  const lookup = useCallback(
    async (ref: string, mail: string) => {
      setState('loading');
      setErrorMessage('');
      try {
        const response = await fetch(
          `/api/reservations/${encodeURIComponent(ref)}?email=${encodeURIComponent(mail)}`,
        );
        const data = await response.json();
        if (!response.ok || !data.success) {
          setReservation(null);
          setState('error');
          setErrorMessage(typeof data.error === 'string' ? data.error : copy.notFound);
          return;
        }
        setReservation(data.reservation as ReservationView);
        setDocuments(Array.isArray(data.documents) ? (data.documents as DocumentRow[]) : []);
        setState('ready');
      } catch {
        setState('error');
        setErrorMessage(copy.notFound);
      }
    },
    [copy],
  );

  useEffect(() => {
    if (initialRef && initialEmail) {
      void lookup(initialRef, initialEmail);
    }
    // Runs once from the query string; later lookups are user-initiated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statusLabel = useMemo(() => {
    const status = reservation?.status;
    if (isReservationStatus(status)) return copy.status[status];
    return reservation?.status || '';
  }, [reservation, copy]);

  const balance = reservation
    ? reservation.balance_due ?? Math.max(0, (reservation.total_price || 0) - (reservation.amount_paid || 0))
    : 0;

  const handlePay = async () => {
    if (!reservation || payState === 'loading') return;
    setPayState('loading');
    setPayMessage('');
    try {
      const catalogue = await fetch('/api/payments').then((response) => response.json());
      const configured = Array.isArray(catalogue?.providers)
        ? catalogue.providers.filter((provider: { configured?: boolean }) => provider?.configured)
        : [];
      if (configured.length === 0) {
        setPayState('message');
        setPayMessage(copy.payUnavailable);
        return;
      }

      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_ref: reservation.booking_ref,
          email: reservation.email || email,
          purpose: (reservation.amount_paid || 0) > 0 ? 'balance' : 'full',
          provider: configured[0].id,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        setPayState('error');
        setPayMessage(typeof data.error === 'string' ? data.error : copy.payUnavailable);
        return;
      }
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl as string;
        return;
      }
      setPayState('message');
      setPayMessage(typeof data.message === 'string' ? data.message : copy.payUnavailable);
    } catch {
      setPayState('error');
      setPayMessage(copy.payUnavailable);
    }
  };

  const fieldClass =
    'h-11 w-full rounded-lg border border-border bg-white px-3 font-sans text-sm text-foreground outline-none focus:border-foreground focus:ring-2 focus:ring-ring';

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-8 text-center">
        <h1 className="font-sans text-2xl font-semibold text-foreground sm:text-3xl">{copy.completeTitle}</h1>
        <p className="mx-auto mt-2 max-w-lg font-sans text-sm text-muted-foreground">{copy.completeSubtitle}</p>
      </header>

      {paymentStatus === 'cancelled' && (
        <div className="mb-6 rounded-lg border border-border bg-surface px-4 py-3 font-sans text-sm text-foreground">
          {copy.paymentCancelled}
        </div>
      )}

      <form
        className="rounded-xl border border-border bg-white p-6 sm:p-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reference.trim() || !email.trim()) return;
          void lookup(reference.trim(), email.trim());
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block font-sans text-sm font-medium text-foreground" htmlFor="lookup-ref">
              {copy.referenceLabel}
            </label>
            <input
              id="lookup-ref"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              className={fieldClass}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-sans text-sm font-medium text-foreground" htmlFor="lookup-email">
              {t.booking.email}
            </label>
            <input
              id="lookup-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
              autoComplete="email"
            />
          </div>
        </div>

        <Button type="submit" variant="orange" size="md" className="mt-6 w-full">
          {copy.viewBooking}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      {state === 'loading' && (
        <div className="mt-8 space-y-3" role="status" aria-label={t.common.loading}>
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      )}

      {state === 'error' && (
        <div className="mt-8 flex items-start gap-2 rounded-lg border border-border bg-surface px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="font-sans text-sm text-foreground">{errorMessage || copy.notFound}</p>
        </div>
      )}

      {state === 'ready' && reservation && (
        <div className="mt-8 space-y-6">
          <div className="rounded-xl border border-border bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-sans text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {copy.referenceLabel}
                </p>
                <p className="font-mono text-lg font-semibold text-foreground">{reservation.booking_ref}</p>
              </div>
              <span className="inline-flex rounded-full bg-primary px-3 py-1 font-sans text-xs font-semibold text-primary-foreground">
                {statusLabel}
              </span>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="font-sans text-xs text-muted-foreground">{copy.totalLabel}</dt>
                <dd className="font-sans text-sm font-semibold text-foreground">
                  {money(reservation.total_price, reservation.currency, locale)}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-xs text-muted-foreground">{copy.paidLabel}</dt>
                <dd className="font-sans text-sm font-semibold text-foreground">
                  {money(reservation.amount_paid, reservation.currency, locale)}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-xs text-muted-foreground">{copy.balanceLabel}</dt>
                <dd className="font-sans text-sm font-semibold text-foreground">
                  {money(balance, reservation.currency, locale)}
                </dd>
              </div>
            </dl>

            {balance > 0 && (
              <div className="mt-6 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="orange"
                  size="md"
                  onClick={handlePay}
                  disabled={payState === 'loading'}
                  className="w-full"
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  {copy.payNow}
                </Button>
                {payState !== 'idle' && payMessage && (
                  <p
                    className={`mt-2 font-sans text-xs ${
                      payState === 'error' ? 'text-destructive' : 'text-muted-foreground'
                    }`}
                  >
                    {payMessage}
                  </p>
                )}
                <p className="mt-2 font-sans text-xs text-muted-foreground">{copy.paidNote}</p>
              </div>
            )}
          </div>

          {documents.length > 0 && (
            <section className="rounded-xl border border-border bg-white p-6">
              <h2 className="mb-3 font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {copy.documentsTitle}
              </h2>
              <ul className="space-y-2">
                {documents.map((document) => (
                  <li key={document.id}>
                    <a
                      href={document.pdf_url || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 font-sans text-sm text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        {document.title || document.type}
                      </span>
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
