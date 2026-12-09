'use client';

import { CarFront, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatKes, formatUsd, type TransferPriceRecord } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';

interface VehicleRow {
  key: string;
  name: string;
  capacity: string;
  usd: string | null;
  kes: string | null;
  featured?: boolean;
}

export function TransferPricingSection({
  record,
  locale,
  className,
}: {
  record: TransferPriceRecord;
  locale: string;
  className?: string;
}) {
  const copy = getPricingCopy(locale);
  const headingId = `transfer-pricing-${record.code.toLowerCase()}`;

  const rows: VehicleRow[] = [
    {
      key: 'saloon',
      name: copy.saloon,
      capacity: copy.saloonCapacity,
      usd: formatUsd(record.saloonUsd),
      kes: formatKes(record.saloonKes),
    },
    {
      key: 'minivan',
      name: copy.minivan,
      capacity: copy.minivanCapacity,
      usd: formatUsd(record.minivanUsd),
      kes: formatKes(record.minivanKes),
      featured: true,
    },
    {
      key: 'land-cruiser',
      name: copy.landCruiser,
      capacity: copy.landCruiserCapacity,
      usd: formatUsd(record.landCruiserUsd),
      kes: formatKes(record.landCruiserKes),
    },
  ];
  const returnKes = formatKes(record.returnMinivanKes);

  return (
    <section
      aria-labelledby={headingId}
      className={cn('scroll-mt-24 rounded-2xl border border-border bg-white p-5 sm:p-7', className)}
    >
      <div className="mb-5 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CarFront className="h-5 w-5 text-teal" aria-hidden="true" />
            <h3
              id={headingId}
              className="font-sans text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            >
              {record.route ?? copy.transferPricingTitle}
            </h3>
          </div>
          <span className="rounded-full bg-warm px-3 py-1 font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-foreground">
            {copy.perVehicleNote}
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="hidden grid-cols-[1.4fr_1fr_1fr] gap-3 bg-warm px-4 py-2.5 font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground sm:grid">
          <span>{copy.vehicle}</span>
          <span className="text-right">USD</span>
          <span className="text-right">KES</span>
        </div>
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li
              key={row.key}
              className={cn(
                'grid grid-cols-2 items-center gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[1.4fr_1fr_1fr]',
                row.featured && 'bg-primary/[0.04]',
              )}
            >
              <div className="col-span-2 sm:col-span-1">
                <p className="font-sans text-sm font-semibold text-foreground">{row.name}</p>
                <p className="font-sans text-xs text-muted-foreground">{row.capacity}</p>
              </div>
              <div className="flex items-baseline justify-between gap-2 sm:block sm:text-right">
                <span className="font-sans text-[0.625rem] uppercase tracking-[0.08em] text-muted-foreground sm:hidden">
                  USD
                </span>
                <span className="font-sans text-sm font-semibold tabular-nums text-foreground">
                  {row.usd ?? copy.notApplicable}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 sm:block sm:text-right">
                <span className="font-sans text-[0.625rem] uppercase tracking-[0.08em] text-muted-foreground sm:hidden">
                  KES
                </span>
                <span className="font-sans text-sm tabular-nums text-muted-foreground">
                  {row.kes ?? copy.notApplicable}
                </span>
              </div>
            </li>
          ))}
          {returnKes && (
            <li className="flex items-center justify-between gap-3 bg-warm/60 px-4 py-3">
              <span className="font-sans text-sm font-medium text-foreground">{copy.returnMinivan}</span>
              <span className="font-sans text-sm font-semibold tabular-nums text-foreground">{returnKes}</span>
            </li>
          )}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-sans text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
          {copy.oneWayNote}
        </span>
        <span>{copy.privateTransportNote}</span>
      </div>
    </section>
  );
}

export function JkiaFlyDriveCard({
  record,
  locale,
  className,
}: {
  record: { perPerson2Guests: number | null; perPerson4Guests: number | null };
  locale: string;
  className?: string;
}) {
  const copy = getPricingCopy(locale);
  const two = formatUsd(record.perPerson2Guests);
  const four = formatUsd(record.perPerson4Guests);

  return (
    <section
      aria-labelledby="jkia-pricing-heading"
      className={cn(
        'scroll-mt-24 overflow-hidden rounded-2xl border border-primary/30 bg-teal text-white',
        className,
      )}
    >
      <div className="flex flex-col gap-1 border-b border-white/15 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="jkia-pricing-heading" className="font-sans text-lg font-semibold text-white">
            {copy.jkiaTitle}
          </h3>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-white">
            {copy.jkiaBadge}
          </span>
        </div>
        <p className="font-sans text-sm leading-6 text-white/80">{copy.jkiaIncludes}</p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-white/15">
        <div className="flex flex-col items-center gap-1 px-3 py-5 text-center">
          <span className="font-sans text-xs text-white/75">{copy.jkiaTwoGuests}</span>
          <span className="font-sans text-2xl font-semibold tabular-nums tracking-tight">
            {two ?? copy.priceOnRequest}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-5 text-center">
          <span className="font-sans text-xs text-white/75">{copy.jkiaFourGuests}</span>
          <span className="font-sans text-2xl font-semibold tabular-nums tracking-tight">
            {four ?? copy.priceOnRequest}
          </span>
        </div>
      </div>
      <p className="border-t border-white/15 px-5 py-3 font-sans text-[0.6875rem] leading-5 text-white/75 sm:px-6">
        {copy.jkiaReconfirm}
      </p>
    </section>
  );
}
