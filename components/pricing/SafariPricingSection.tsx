'use client';

import Link from 'next/link';
import { CalendarRange, Info, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  formatEur,
  formatKes,
  formatUsd,
  hasResidentRates,
  type SafariPriceRecord,
  type SeasonPrices,
} from '@/lib/pricing-2027';
import { getPricingCopy, withTokens, PACKAGE_NOTE_COPY } from '@/lib/pricing-i18n';

function PriceCell({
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
    <div className="flex flex-col items-center gap-1 px-2 py-3 text-center">
      <span className="font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </span>
      <span
        className={cn(
          'font-sans font-semibold tabular-nums tracking-tight',
          price ? 'text-lg text-foreground sm:text-xl' : 'text-sm text-muted-foreground',
        )}
      >
        {price ?? fallback}
      </span>
    </div>
  );
}

function SeasonCard({
  title,
  range,
  prices,
  guests,
  fallback,
  highlight,
}: {
  title: string;
  range: string;
  prices: SeasonPrices;
  guests: [string, string, string];
  fallback: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border bg-white',
        highlight ? 'border-primary/40 shadow-sm' : 'border-border',
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5',
          highlight ? 'bg-teal text-white' : 'bg-warm text-foreground',
        )}
      >
        <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold">
          <CalendarRange className="h-4 w-4" aria-hidden="true" />
          {title}
        </span>
        <span className={cn('font-sans text-xs', highlight ? 'text-white/80' : 'text-muted-foreground')}>
          {range}
        </span>
      </div>
      <div className="grid grid-cols-3 divide-x divide-border">
        <PriceCell label={guests[0]} amount={prices.p2} fallback={fallback} />
        <PriceCell label={guests[1]} amount={prices.p4} fallback={fallback} />
        <PriceCell label={guests[2]} amount={prices.p6} fallback={fallback} />
      </div>
    </div>
  );
}

export function SafariPricingSection({
  record,
  locale,
  className,
  bookHref,
  bookLabel,
  selectedSeason,
  onSeasonChange,
  seasonLabel,
}: {
  record: SafariPriceRecord;
  locale: string;
  className?: string;
  bookHref?: string;
  bookLabel?: string;
  selectedSeason?: 'low' | 'high';
  onSeasonChange?: (season: 'low' | 'high') => void;
  seasonLabel?: string;
}) {
  const copy = getPricingCopy(locale);
  const guests: [string, string, string] = [copy.guests2, copy.guests4, copy.guests6];

  const resident = formatKes(record.residentKesHigh4);
  const citizen = formatKes(record.citizenKesHigh4);
  const single = formatUsd(record.singleSupplementHigh);
  const eurHigh = formatEur(record.eurPerPersonHigh4);

  const infoRows: Array<{ label: string; value: string }> = [];
  if (single && record.singleSupplementHigh) {
    infoRows.push({ label: copy.singleSupplement, value: single });
  }
  if (eurHigh) {
    infoRows.push({ label: copy.eurFourGuestsHigh, value: eurHigh });
  }

  const residentLine = hasResidentRates(record)
    ? withTokens(copy.residentCitizensLine, {
        resident: resident ?? copy.priceOnRequest,
        citizen: citizen ?? copy.priceOnRequest,
      })
    : record.residentOnRequest
      ? copy.residentOnRequest
      : null;

  const notes = record.noteKeys
    .map((key) => {
      const copyKey = PACKAGE_NOTE_COPY[key];
      return copyKey ? copy[copyKey] : null;
    })
    .filter((note): note is string => Boolean(note));

  return (
    <section
      id="pricing"
      aria-labelledby="safari-pricing-heading"
      className={cn('scroll-mt-36 rounded-2xl border border-border bg-warm/60 p-5 sm:p-7 lg:scroll-mt-44', className)}
    >
      <div className="mb-5 flex flex-col gap-2 sm:mb-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-teal" aria-hidden="true" />
          <h2
            id="safari-pricing-heading"
            className="font-sans text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            {copy.safariPricingTitle}
          </h2>
        </div>
        <p className="font-sans text-sm leading-6 text-muted-foreground">{copy.safariPricingLead}</p>
      </div>

      {selectedSeason && onSeasonChange && (
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-semibold text-foreground">{seasonLabel}</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={selectedSeason === 'low'} onClick={() => onSeasonChange('low')} className={`min-h-11 rounded-full border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedSeason === 'low' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white text-foreground'}`}>{copy.lowSeason}</button>
            <button type="button" aria-pressed={selectedSeason === 'high'} onClick={() => onSeasonChange('high')} className={`min-h-11 rounded-full border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedSeason === 'high' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white text-foreground'}`}>{copy.highSeason}</button>
          </div>
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <SeasonCard
          title={copy.lowSeason}
          range={copy.lowSeasonRange}
          prices={record.low}
          guests={guests}
          fallback={copy.notApplicable}
        />
        <SeasonCard
          title={copy.highSeason}
          range={copy.highSeasonRange}
          prices={record.high}
          guests={guests}
          fallback={copy.notApplicable}
          highlight
        />
      </div>

      {(infoRows.length > 0 || residentLine) && (
        <div className="mt-5 rounded-xl border border-border bg-white p-4 sm:p-5">
          <h3 className="mb-3 inline-flex items-center gap-2 font-sans text-sm font-semibold text-foreground">
            <Info className="h-4 w-4 text-teal" aria-hidden="true" />
            {copy.additionalInfo}
          </h3>
          <dl className="grid gap-2 sm:grid-cols-2">
            {infoRows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3 sm:flex-col sm:items-start sm:gap-1">
                <dt className="font-sans text-xs leading-5 text-muted-foreground">{row.label}</dt>
                <dd className="font-sans text-sm font-semibold tabular-nums text-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
          {residentLine && (
            <p className="mt-3 border-t border-border pt-3 font-sans text-xs leading-5 text-muted-foreground">
              {residentLine}
            </p>
          )}
        </div>
      )}

      {bookHref && bookLabel && (
        <div className="mt-5">
          <Link href={bookHref} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto">{bookLabel}</Link>
        </div>
      )}

      {notes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {notes.map((note) => (
            <li key={note} className="flex gap-2 font-sans text-xs leading-5 text-muted-foreground">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
