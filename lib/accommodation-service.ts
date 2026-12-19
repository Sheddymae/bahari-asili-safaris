import { unstable_cache } from 'next/cache';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { normalizeLocale } from '@/lib/locale-content';
import {
  rowToAccommodation,
  rowToAccommodationImage,
  rowToSafariAccommodation,
  type Accommodation,
  type AccommodationImage,
  type AccommodationImageRow,
  type AccommodationRow,
  type SafariAccommodation,
  type SafariAccommodationRow,
} from '@/lib/accommodation-types';

/**
 * Accommodation reads.
 *
 * Public reads only ever return active accommodation and images whose
 * verification_status = 'verified' (enforced by RLS and re-checked here).
 * Every read is wrapped so a missing/unmigrated table degrades to an empty
 * result instead of breaking the safari detail page.
 */

// Note: accommodation_images is deliberately NOT embedded here. There is no
// direct FK from safari_accommodations to accommodation_images (images hang
// off accommodations, which has two FKs to images), so a PostgREST embed
// errors and would silently return nothing. Images are fetched separately
// below and attached per accommodation.
const SAFARI_ACCOMMODATION_SELECT = `
  id, safari_slug, safari_locale, accommodation_id, role, room_type, notes, sort_order,
  accommodations ( * )
`;

async function tryQuery<T>(label: string, run: () => unknown): Promise<T | null> {
  try {
    const { data, error } = (await run()) as {
      data: T | null;
      error: { message: string } | null;
    };
    if (error) {
      console.error(`[accommodations] ${label}:`, error.message);
      return null;
    }
    return data;
  } catch (error) {
    console.error(`[accommodations] ${label}:`, error);
    return null;
  }
}

function safeAdmin(): ReturnType<typeof getSupabaseAdmin> | null {
  try {
    return getSupabaseAdmin();
  } catch (error) {
    console.error('[accommodations] admin client unavailable:', error);
    return null;
  }
}

const getCachedSafariAccommodations = unstable_cache(
  async (safariSlug: string, locale: string): Promise<SafariAccommodation[]> => {
    const admin = safeAdmin();
    if (!admin) return [];
    const rows = await tryQuery<SafariAccommodationRow[]>('safari accommodations', () =>
      admin
        .from('safari_accommodations')
        .select(SAFARI_ACCOMMODATION_SELECT)
        .eq('safari_slug', safariSlug)
        .eq('safari_locale', locale)
        .order('sort_order', { ascending: true }),
    );
    if (!rows || rows.length === 0) return [];

    const accommodationIds = Array.from(new Set(rows.map((row) => row.accommodation_id)));
    const imageRows = await tryQuery<AccommodationImageRow[]>('safari accommodation images', () =>
      admin
        .from('accommodation_images')
        .select('*')
        .in('accommodation_id', accommodationIds)
        .eq('verification_status', 'verified')
        .order('sort_order', { ascending: true }),
    );
    const imagesByAccommodation = new Map<string, AccommodationImageRow[]>();
    for (const image of imageRows ?? []) {
      const list = imagesByAccommodation.get(image.accommodation_id) ?? [];
      list.push(image);
      imagesByAccommodation.set(image.accommodation_id, list);
    }

    return rows
      .map((row) =>
        rowToSafariAccommodation({
          ...row,
          accommodation_images: imagesByAccommodation.get(row.accommodation_id) ?? [],
        }),
      )
      .filter((item): item is SafariAccommodation => item !== null && item.accommodation.isActive);
  },
  ['safari-accommodations'],
  { revalidate: 300, tags: ['accommodations'] },
);

/**
 * Accommodation linked to one safari. English is the canonical locale for
 * links: when the requested locale returns nothing (links are seeded in
 * 'en'), fall back to 'en' so the same lodge properties show in every
 * language. Lodge names are proper nouns and are not translated.
 */
export async function getSafariAccommodations(
  safariSlug: string,
  localeInput?: string | null,
): Promise<SafariAccommodation[]> {
  const locale = normalizeLocale(localeInput ?? undefined);
  const localized = await getCachedSafariAccommodations(safariSlug, locale);
  if (localized.length > 0 || locale === 'en') return localized;
  return getCachedSafariAccommodations(safariSlug, 'en');
}

const getCachedAccommodation = unstable_cache(
  async (slug: string): Promise<{ accommodation: Accommodation; images: AccommodationImage[] } | null> => {
    const admin = safeAdmin();
    if (!admin) return null;
    const accommodationRow = await tryQuery<AccommodationRow | null>('accommodation by slug', () =>
      admin
        .from('accommodations')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle(),
    );
    if (!accommodationRow) return null;

    const imageRows = await tryQuery<AccommodationImageRow[]>('accommodation images', () =>
      admin
        .from('accommodation_images')
        .select('*')
        .eq('accommodation_id', accommodationRow.id)
        .eq('verification_status', 'verified')
        .order('sort_order', { ascending: true }),
    );

    return {
      accommodation: rowToAccommodation(accommodationRow),
      images: (imageRows ?? []).map(rowToAccommodationImage),
    };
  },
  ['accommodation-by-slug'],
  { revalidate: 300, tags: ['accommodations'] },
);

export async function getAccommodationBySlug(
  slug: string,
): Promise<{ accommodation: Accommodation; images: AccommodationImage[] } | null> {
  return getCachedAccommodation(slug);
}

const getCachedActiveAccommodations = unstable_cache(
  async (): Promise<Accommodation[]> => {
    const admin = safeAdmin();
    if (!admin) return [];
    const rows = await tryQuery<AccommodationRow[]>('active accommodations', () =>
      admin.from('accommodations').select('*').eq('is_active', true).order('name', { ascending: true }),
    );
    if (!rows) return [];
    return rows.map(rowToAccommodation);
  },
  ['active-accommodations'],
  { revalidate: 300, tags: ['accommodations'] },
);

export async function getActiveAccommodations(): Promise<Accommodation[]> {
  return getCachedActiveAccommodations();
}
