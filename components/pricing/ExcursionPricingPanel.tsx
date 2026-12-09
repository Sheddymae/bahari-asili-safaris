'use client';

import { Clock, MapPin, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatEur, formatKes, formatUsd, type ExcursionPriceRecord } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';

function GuestPrice({
  label,
  amount,
  fallback,
}: {
  label: string;
  amount: number | null;
  fallback: string;
}) {
  const price = formatUsd(amount);
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-white px-2 py-4 text-center">
      <span className="font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </span>
      <span
        className={cn(
          'font-sans font-semibold tabular-nums tracking-tight',
          price ? 'text-xl text-foreground sm:text-2xl' : 'text-sm text-muted-foreground',
        )}
      >
        {price ?? fallback}
      </span>
    </div>
  );
}

export function ExcursionPricingPanel({
  record,
  locale,
  duration,
  className,
}: {
  record: ExcursionPriceRecord;
  locale: string;
  duration?: string | null;
  className?: string;
}) {
  const copy = getPricingCopy(locale);

  const eur = formatEur(record.eur4);
  const resident = formatKes(record.residentKes4);
  const citizen = formatKes(record.citizenKes4);

  const secondary = [
    eur ? { label: copy.eurFourGuests, value: eur } : null,
    resident ? { label: copy.residentFourGuests, value: resident } : null,
    citizen ? { label: copy.citizenFourGuests, value: citizen } : null,
  ].filter((row): row is { label: string; value: string } => Boolean(row));

  return (
    <section
      id="pricing"
      aria-labelledby="excursion-pricing-heading"
      className={cn('scroll-mt-24 rounded-2xl border border-border bg-warm/60 p-5 sm:p-7', className)}
    >
      <div className="mb-5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-teal" aria-hidden="true" />
          <h2
            id="excursion-pricing-heading"
            className="font-sans text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            {copy.excursionPricingTitle}
          </h2>
        </div>
        <p className="font-sans text-sm leading-6 text-muted-foreground">{copy.excursionPricingLead}</p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <GuestPrice label={copy.guests2} amount={record.p2} fallback={copy.notApplicable} />
        <GuestPrice label={copy.guests4} amount={record.p4} fallback={copy.notApplicable} />
        <GuestPrice label={copy.guests6} amount={record.p6} fallback={copy.notApplicable} />
      </div>

      {secondary.length > 0 && (
        <dl className="mt-4 grid gap-2 rounded-xl border border-border bg-white p-4 sm:grid-cols-3">
          {secondary.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-3 sm:flex-col sm:items-start sm:gap-1">
              <dt className="font-sans text-[0.6875rem] leading-5 text-muted-foreground">{row.label}</dt>
              <dd className="font-sans text-sm font-semibold tabular-nums text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-xs text-muted-foreground">
        {(duration || record.duration) && (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
            {copy.duration}: {duration || record.duration}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
          {copy.pickupIncluded}
        </span>
      </div>
    </section>
  );
}
