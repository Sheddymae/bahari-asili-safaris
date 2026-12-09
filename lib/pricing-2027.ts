/**
 * Centralized 2027 pricing access layer.
 *
 * All public prices come from `lib/pricing-2027.generated.ts`, which is
 * regenerated from the owner's workbook by `npm run prices:import`.
 * Components must never hardcode a price.
 *
 * Rules enforced here:
 *  - A missing source value is `null`. Callers render nothing rather than "$0".
 *  - Text such as "On request" is never formatted as money.
 *  - "From" prices use the Low-season 6-guest rate (safaris) or the 6-guest
 *    rate (excursions), exactly as specified.
 */

import { safariRouteSlug } from '@/lib/safari-slugs';
import {
  EXCURSION_PRICES,
  JKIA_FLY_DRIVE,
  PRICING_SOURCE,
  SAFARI_PRICES,
  TRANSFER_PRICES,
  type ExcursionPriceRecord,
  type SafariPriceRecord,
  type SeasonPrices,
  type TransferPriceRecord,
} from '@/lib/pricing-2027.generated';

export {
  EXCURSION_PRICES,
  JKIA_FLY_DRIVE,
  PRICING_SOURCE,
  SAFARI_PRICES,
  TRANSFER_PRICES,
  type ExcursionPriceRecord,
  type SafariPriceRecord,
  type SeasonPrices,
  type TransferPriceRecord,
};

export type PriceCurrency = 'USD' | 'KES' | 'EUR';

/* -------------------------------------------------------------------------- */
/* formatting                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Prices are quoted in whole units. Grouping is fixed to `en-US` so a price
 * reads identically in all eight languages ($1,250 / KES 39,000 / €450) and
 * table columns never jitter between locales.
 */
const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatMoney(value: number | null | undefined, currency: PriceCurrency): string | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  switch (currency) {
    case 'USD':
      return `$${NUMBER.format(rounded)}`;
    case 'KES':
      return `KES ${NUMBER.format(rounded)}`;
    case 'EUR':
      return `€${NUMBER.format(rounded)}`;
    default:
      return null;
  }
}

export const formatUsd = (value: number | null | undefined) => formatMoney(value, 'USD');
export const formatKes = (value: number | null | undefined) => formatMoney(value, 'KES');
export const formatEur = (value: number | null | undefined) => formatMoney(value, 'EUR');

/* -------------------------------------------------------------------------- */
/* seasons                                                                     */
/* -------------------------------------------------------------------------- */

export const SEASONS = {
  low: { id: 'low' as const, startsMonth: 1, endsMonth: 6 },
  high: { id: 'high' as const, startsMonth: 7, endsMonth: 12 },
  festive: { id: 'festive' as const, startsDay: '12-20', endsDay: '01-05' },
};

/* -------------------------------------------------------------------------- */
/* safaris                                                                     */
/* -------------------------------------------------------------------------- */

const SAFARI_BY_CODE = new Map(SAFARI_PRICES.map((r) => [r.code, r]));
const SAFARI_BY_SLUG = new Map(
  SAFARI_PRICES.filter((r) => r.routeSlug).map((r) => [r.routeSlug as string, r]),
);

export function getSafariPriceByCode(code: string | null | undefined): SafariPriceRecord | undefined {
  if (!code) return undefined;
  return SAFARI_BY_CODE.get(code);
}

export function getSafariPriceBySlug(slug: string | null | undefined): SafariPriceRecord | undefined {
  if (!slug) return undefined;
  return SAFARI_BY_SLUG.get(slug);
}

/**
 * Resolve a catalogue safari (legacy id such as `experience`, or a descriptive
 * slug such as `3-day-serengeti`) to its workbook record.
 */
export function resolveSafariPrice(
  safari: { id: string } | string | null | undefined,
): SafariPriceRecord | undefined {
  if (!safari) return undefined;
  const slug = typeof safari === 'string' ? safari : safariRouteSlug(safari);
  return SAFARI_BY_SLUG.get(slug) ?? SAFARI_BY_CODE.get(slug);
}

/** "From" price: Low season, 6 guests. `null` when the source value is missing. */
export function safariStartingPrice(record: SafariPriceRecord | undefined): number | null {
  if (!record) return null;
  return record.low.p6;
}

export function seasonColumn(season: 'low' | 'high', record: SafariPriceRecord): SeasonPrices {
  return season === 'low' ? record.low : record.high;
}

/** Kenya safari: resident + citizen rates are published. Regional: on request. */
export function hasResidentRates(record: SafariPriceRecord): boolean {
  return record.residentKesHigh4 !== null || record.citizenKesHigh4 !== null;
}

/* -------------------------------------------------------------------------- */
/* excursions                                                                  */
/* -------------------------------------------------------------------------- */

const EXCURSION_BY_ID = new Map(
  EXCURSION_PRICES.filter((r) => r.id).map((r) => [r.id as string, r]),
);
const EXCURSION_BY_CODE = new Map(EXCURSION_PRICES.map((r) => [r.code, r]));

export function getExcursionPriceById(id: string | null | undefined): ExcursionPriceRecord | undefined {
  if (!id) return undefined;
  return EXCURSION_BY_ID.get(id);
}

export function getExcursionPriceByCode(code: string | null | undefined): ExcursionPriceRecord | undefined {
  if (!code) return undefined;
  return EXCURSION_BY_CODE.get(code);
}

/** "From" price for an excursion: 6 guests. `null` when missing. */
export function excursionStartingPrice(record: ExcursionPriceRecord | undefined): number | null {
  if (!record) return null;
  return record.p6;
}

/* -------------------------------------------------------------------------- */
/* transfers                                                                   */
/* -------------------------------------------------------------------------- */

export function getTransferPrice(code: string): TransferPriceRecord | undefined {
  return TRANSFER_PRICES.find((r) => r.code === code);
}

/* -------------------------------------------------------------------------- */
/* policies                                                                    */
/* -------------------------------------------------------------------------- */

export const PRICING_POLICY = {
  childRate: PRICING_SOURCE.childRate ?? 0.75,
  childAgeRange: [3, 11] as const,
  freeUnder: 3,
  year: PRICING_SOURCE.year,
} as const;
