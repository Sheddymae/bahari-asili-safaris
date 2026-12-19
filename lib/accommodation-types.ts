/**
 * Accommodation (lodge) domain types.
 *
 * Mirrors the tables created by
 * supabase/migrations/20261219120000_accommodation_layer.sql.
 *
 * Design notes:
 *  - A lodge is a reusable property record; safaris reference it through
 *    `safari_accommodations` with a commercial `role`.
 *  - Image rights metadata lives on the image row. Only images with
 *    verification_status = 'verified' are ever exposed publicly (enforced
 *    by RLS and again in the service layer).
 *  - `room_types`, `meal_plan` and `facilities` are string arrays today; a
 *    child table can replace them once verified room data exists.
 */

export type AccommodationCategory = 'standard' | 'comfort' | 'superior' | 'luxury';

export type AccommodationImageCategory = 'exterior' | 'interior' | 'views';

export type ImageVerificationStatus =
  | 'verified'
  | 'permission_required'
  | 'rejected'
  | 'generic_destination';

export type SafariAccommodationRole = 'included' | 'alternative' | 'premium_upgrade';

export interface Accommodation {
  id: string;
  slug: string;
  name: string;
  category: AccommodationCategory;
  description: string | null;
  shortDescription: string | null;
  officialWebsite: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  destination: string | null;
  park: string | null;
  roomTypes: string[];
  mealPlan: string[];
  facilities: string[];
  featuredImageId: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AccommodationImage {
  id: string;
  accommodationId: string;
  category: AccommodationImageCategory;
  storagePath: string;
  publicUrl: string;
  altText: string | null;
  caption: string | null;
  credit: string | null;
  sourceUrl: string | null;
  sourcePageUrl: string | null;
  licenceName: string | null;
  licenceUrl: string | null;
  photographer: string | null;
  verificationStatus: ImageVerificationStatus;
  width: number | null;
  height: number | null;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** A lodge linked to a safari, with the commercial role it plays there. */
export interface SafariAccommodation {
  id: string;
  safariSlug: string;
  safariLocale: string;
  accommodationId: string;
  role: SafariAccommodationRole;
  roomType: string | null;
  notes: string | null;
  sortOrder: number;
  accommodation: Accommodation;
  images: AccommodationImage[];
}

/** Raw row shapes as returned by Supabase (snake_case). */
export interface AccommodationRow {
  id: string;
  slug: string;
  name: string;
  category: AccommodationCategory;
  description: string | null;
  short_description: string | null;
  official_website: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  destination: string | null;
  park: string | null;
  room_types: string[] | null;
  meal_plan: string[] | null;
  facilities: string[] | null;
  featured_image_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccommodationImageRow {
  id: string;
  accommodation_id: string;
  category: AccommodationImageCategory;
  storage_path: string;
  public_url: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
  source_url: string | null;
  source_page_url: string | null;
  licence_name: string | null;
  licence_url: string | null;
  photographer: string | null;
  verification_status: ImageVerificationStatus;
  width: number | null;
  height: number | null;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SafariAccommodationRow {
  id: string;
  safari_slug: string;
  safari_locale: string;
  accommodation_id: string;
  role: SafariAccommodationRole;
  room_type: string | null;
  notes: string | null;
  sort_order: number;
  accommodations: AccommodationRow | null;
  /** Attached by the service after a separate lookup (no direct FK from
   *  safari_accommodations to accommodation_images exists). */
  accommodation_images?: AccommodationImageRow[] | null;
}

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

export function rowToAccommodation(row: AccommodationRow): Accommodation {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    shortDescription: row.short_description,
    officialWebsite: row.official_website,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    destination: row.destination,
    park: row.park,
    roomTypes: asStringArray(row.room_types),
    mealPlan: asStringArray(row.meal_plan),
    facilities: asStringArray(row.facilities),
    featuredImageId: row.featured_image_id,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToAccommodationImage(row: AccommodationImageRow): AccommodationImage {
  return {
    id: row.id,
    accommodationId: row.accommodation_id,
    category: row.category,
    storagePath: row.storage_path,
    publicUrl: row.public_url,
    altText: row.alt_text,
    caption: row.caption,
    credit: row.credit,
    sourceUrl: row.source_url,
    sourcePageUrl: row.source_page_url,
    licenceName: row.licence_name,
    licenceUrl: row.licence_url,
    photographer: row.photographer,
    verificationStatus: row.verification_status,
    width: row.width,
    height: row.height,
    isFeatured: row.is_featured,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToSafariAccommodation(row: SafariAccommodationRow): SafariAccommodation | null {
  if (!row.accommodations) return null;
  const images = (row.accommodation_images ?? [])
    .map(rowToAccommodationImage)
    .filter((image) => image.verificationStatus === 'verified')
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return {
    id: row.id,
    safariSlug: row.safari_slug,
    safariLocale: row.safari_locale,
    accommodationId: row.accommodation_id,
    role: row.role,
    roomType: row.room_type,
    notes: row.notes,
    sortOrder: row.sort_order,
    accommodation: rowToAccommodation(row.accommodations),
    images,
  };
}
