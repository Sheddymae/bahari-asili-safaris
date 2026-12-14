/**
 * Country grouping for the safari catalogue.
 *
 * The Safari record has no country column, and inventing one per package would
 * mean hand-maintaining 45 separate values. Instead the country is derived from
 * the parks the package actually visits, which is the same data the card kicker
 * and the detail page already rely on.
 *
 * Order matters: the more specific countries are tested first so a future
 * package that also lists a Kenyan park is still filed under its true country.
 * No package in the current catalogue spans two countries.
 */
export type SafariCountry = 'Kenya' | 'Tanzania' | 'Uganda' | 'Rwanda';

/** Display order on the tours page: the largest catalogue first. */
export const SAFARI_COUNTRY_ORDER: readonly SafariCountry[] = ['Kenya', 'Tanzania', 'Uganda', 'Rwanda'];

const COUNTRY_RULES: ReadonlyArray<{ country: SafariCountry; match: RegExp }> = [
  { country: 'Rwanda', match: /akagera|nyungwe|volcanoes/i },
  {
    country: 'Uganda',
    match: /bwindi|bunyonyi|murchison|elizabeth|kibale|mburo|kidepo|entebbe/i,
  },
  {
    country: 'Tanzania',
    match: /serengeti|ngorongoro|tarangire|zanzibar|manyara|ruaha|nyerere|arusha|kilimanjaro/i,
  },
  {
    country: 'Kenya',
    match: /tsavo|amboseli|masai mara|maasai mara|taita|samburu|ol pejeta|nakuru|naivasha|hell.{0,2}s gate|laikipia|meru|diani|watamu|kenya|kenia/i,
  },
];

/** Country of the first park that matches a known park, or null when unknown. */
export function safariCountry(safari: { parks: readonly string[] }): SafariCountry | null {
  for (const park of safari.parks) {
    const rule = COUNTRY_RULES.find((candidate) => candidate.match.test(park));
    if (rule) return rule.country;
  }
  return null;
}

export interface SafariCountryGroup<T> {
  /** 'other' collects packages whose parks no rule recognised. */
  key: SafariCountry | 'other';
  items: T[];
}

/**
 * Groups packages by country in display order. Empty countries are omitted, and
 * a package no rule recognises lands in a trailing 'other' group rather than
 * being silently dropped from the page.
 */
export function groupSafarisByCountry<T extends { parks: readonly string[] }>(
  list: readonly T[],
): SafariCountryGroup<T>[] {
  const buckets = new Map<SafariCountry | 'other', T[]>();
  for (const item of list) {
    const key = safariCountry(item) ?? 'other';
    const bucket = buckets.get(key);
    if (bucket) bucket.push(item);
    else buckets.set(key, [item]);
  }

  const groups: SafariCountryGroup<T>[] = [];
  for (const country of SAFARI_COUNTRY_ORDER) {
    const items = buckets.get(country);
    if (items?.length) groups.push({ key: country, items });
  }
  const other = buckets.get('other');
  if (other?.length) groups.push({ key: 'other', items: other });
  return groups;
}
