import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { requireAdmin } from '@/lib/admin-api';
import {
  rowToAccommodation,
  rowToAccommodationImage,
  type AccommodationCategory,
  type AccommodationImageCategory,
  type ImageVerificationStatus,
  type SafariAccommodationRole,
} from '@/lib/accommodation-types';

/**
 * Admin accommodation management (service-role, behind requireAdmin).
 *
 *   GET    ?slug=<safari-slug>            list a safari's linked lodges
 *   GET    ?accommodation=<lodge-slug>    one lodge + all of its images
 *                                          (including unverified candidates,
 *                                           for the research workflow)
 *   POST   { action: 'upsertAccommodation', accommodation }
 *   POST   { action: 'linkSafari', safariSlug, locale?, accommodationId, role, roomType?, notes?, sortOrder? }
 *   POST   { action: 'unlinkSafari', id }
 *   POST   { action: 'setImageVerification', imageId, status }   verified | permission_required | rejected
 *   POST   { action: 'setFeaturedImage', accommodationId, imageId }
 *   POST   { action: 'reorderImages', accommodationId, orderedIds }
 *
 * Image uploads themselves go through /api/admin/media (bucket
 * 'bahari-media', category 'lodges'); this route only manages the
 * accommodation_images metadata rows that point at those objects.
 */

const CATEGORIES: AccommodationCategory[] = ['standard', 'comfort', 'superior', 'luxury'];
const IMAGE_CATEGORIES: AccommodationImageCategory[] = ['exterior', 'interior', 'views'];
const VERIFICATION_STATUSES: ImageVerificationStatus[] = [
  'verified',
  'permission_required',
  'rejected',
  'generic_destination',
];
const ROLES: SafariAccommodationRole[] = ['included', 'alternative', 'premium_upgrade'];

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const nullableText = (value: unknown): string | null => {
  const trimmed = text(value);
  return trimmed ? trimmed : null;
};
const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : [];
const slugify = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const badRequest = (message: string) =>
  NextResponse.json({ success: false, error: message }, { status: 400 });

export async function GET(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  try {
    const params = new URL(req.url).searchParams;
    const admin = getSupabaseAdmin();

    const accommodationSlug = params.get('accommodation')?.trim();
    if (accommodationSlug) {
      const { data: accommodationRow, error } = await admin
        .from('accommodations')
        .select('*')
        .eq('slug', accommodationSlug)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!accommodationRow) return NextResponse.json({ success: false, error: 'Accommodation not found' }, { status: 404 });

      const { data: imageRows, error: imageError } = await admin
        .from('accommodation_images')
        .select('*')
        .eq('accommodation_id', accommodationRow.id)
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true });
      if (imageError) throw new Error(imageError.message);

      return NextResponse.json({
        success: true,
        accommodation: rowToAccommodation(accommodationRow),
        images: (imageRows ?? []).map(rowToAccommodationImage),
      });
    }

    const safariSlug = params.get('safari')?.trim() ?? '';
    const locale = params.get('locale')?.trim() || 'en';
    const { data, error } = await admin
      .from('safari_accommodations')
      .select(
        `id, safari_slug, safari_locale, accommodation_id, role, room_type, notes, sort_order,
         accommodations ( * )`,
      )
      .eq('safari_slug', safariSlug)
      .eq('safari_locale', locale)
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);

    // Fetch images in a second query: safari_accommodations has no direct FK
    // to accommodation_images, so a PostgREST embed would fail.
    const links = data ?? [];
    const accommodationIds = Array.from(new Set(links.map((row) => row.accommodation_id)));
    let images: Record<string, unknown>[] = [];
    if (accommodationIds.length > 0) {
      const { data: imageRows, error: imageError } = await admin
        .from('accommodation_images')
        .select('*')
        .in('accommodation_id', accommodationIds)
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true });
      if (imageError) throw new Error(imageError.message);
      images = imageRows ?? [];
    }
    const imagesByAccommodation = new Map<string, Record<string, unknown>[]>();
    for (const image of images) {
      const key = String(image.accommodation_id);
      const list = imagesByAccommodation.get(key) ?? [];
      list.push(image);
      imagesByAccommodation.set(key, list);
    }

    return NextResponse.json({
      success: true,
      links: links.map((link) => ({
        ...link,
        accommodation_images: imagesByAccommodation.get(link.accommodation_id) ?? [],
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to load accommodation' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = text(body.action);
    const admin = getSupabaseAdmin();

    if (action === 'upsertAccommodation') {
      const input = (body.accommodation ?? {}) as Record<string, unknown>;
      const name = text(input.name);
      if (!name) return badRequest('Accommodation name is required.');
      const slug = slugify(text(input.slug) || name);
      if (!slug) return badRequest('A valid slug is required.');
      const category = text(input.category) as AccommodationCategory;
      const payload = {
        slug,
        name,
        category: CATEGORIES.includes(category) ? category : 'standard',
        description: nullableText(input.description),
        short_description: nullableText(input.shortDescription),
        official_website: nullableText(input.officialWebsite),
        address: nullableText(input.address),
        latitude: typeof input.latitude === 'number' ? input.latitude : null,
        longitude: typeof input.longitude === 'number' ? input.longitude : null,
        destination: nullableText(input.destination),
        park: nullableText(input.park),
        room_types: stringArray(input.roomTypes),
        meal_plan: stringArray(input.mealPlan),
        facilities: stringArray(input.facilities),
        is_active: input.isActive === undefined ? true : Boolean(input.isActive),
      };
      const id = text(input.id);
      const query = id
        ? admin.from('accommodations').update(payload).eq('id', id)
        : admin.from('accommodations').insert(payload);
      const { data, error } = await query.select().single();
      if (error) throw new Error(error.message);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true, accommodation: rowToAccommodation(data) });
    }

    if (action === 'linkSafari') {
      const safariSlug = text(body.safariSlug);
      const accommodationId = text(body.accommodationId);
      const role = text(body.role) as SafariAccommodationRole;
      if (!safariSlug || !accommodationId) return badRequest('safariSlug and accommodationId are required.');
      if (!ROLES.includes(role)) return badRequest('role must be included, alternative or premium_upgrade.');
      const { data, error } = await admin
        .from('safari_accommodations')
        .upsert(
          {
            safari_slug: safariSlug,
            safari_locale: text(body.locale) || 'en',
            accommodation_id: accommodationId,
            role,
            room_type: nullableText(body.roomType),
            notes: nullableText(body.notes),
            sort_order: typeof body.sortOrder === 'number' ? body.sortOrder : 0,
          },
          { onConflict: 'safari_slug,safari_locale,accommodation_id,role' },
        )
        .select()
        .single();
      if (error) throw new Error(error.message);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true, link: data });
    }

    if (action === 'unlinkSafari') {
      const id = text(body.id);
      if (!id) return badRequest('Link id is required.');
      const { error } = await admin.from('safari_accommodations').delete().eq('id', id);
      if (error) throw new Error(error.message);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true });
    }

    if (action === 'registerImage') {
      const accommodationId = text(body.accommodationId);
      const storagePath = text(body.storagePath);
      const category = text(body.category) as AccommodationImageCategory;
      if (!accommodationId || !storagePath) return badRequest('accommodationId and storagePath are required.');
      if (!IMAGE_CATEGORIES.includes(category)) return badRequest('category must be exterior, interior or views.');
      const publicUrl =
        admin.storage.from('bahari-media').getPublicUrl(storagePath).data.publicUrl;
      const { data, error } = await admin
        .from('accommodation_images')
        .insert({
          accommodation_id: accommodationId,
          category,
          storage_path: storagePath,
          public_url: publicUrl,
          alt_text: nullableText(body.altText),
          caption: nullableText(body.caption),
          credit: nullableText(body.credit),
          source_url: nullableText(body.sourceUrl),
          source_page_url: nullableText(body.sourcePageUrl),
          licence_name: nullableText(body.licenceName),
          licence_url: nullableText(body.licenceUrl),
          photographer: nullableText(body.photographer),
          verification_status: 'permission_required',
          width: typeof body.width === 'number' ? body.width : null,
          height: typeof body.height === 'number' ? body.height : null,
          is_featured: false,
          sort_order: typeof body.sortOrder === 'number' ? body.sortOrder : 0,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true, image: rowToAccommodationImage(data) });
    }

    if (action === 'setImageVerification') {
      const imageId = text(body.imageId);
      const status = text(body.status) as ImageVerificationStatus;
      if (!imageId) return badRequest('imageId is required.');
      if (!VERIFICATION_STATUSES.includes(status)) return badRequest('Invalid verification status.');
      const { data, error } = await admin
        .from('accommodation_images')
        .update({ verification_status: status })
        .eq('id', imageId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true, image: rowToAccommodationImage(data) });
    }

    if (action === 'setFeaturedImage') {
      const accommodationId = text(body.accommodationId);
      const imageId = text(body.imageId);
      if (!accommodationId || !imageId) return badRequest('accommodationId and imageId are required.');
      const { data: image, error: lookupError } = await admin
        .from('accommodation_images')
        .select('id, verification_status')
        .eq('id', imageId)
        .eq('accommodation_id', accommodationId)
        .maybeSingle();
      if (lookupError) throw new Error(lookupError.message);
      if (!image) return badRequest('Image does not belong to this accommodation.');
      if (image.verification_status !== 'verified') {
        return badRequest('Only a verified image can be featured.');
      }
      const { error: clearError } = await admin
        .from('accommodation_images')
        .update({ is_featured: false })
        .eq('accommodation_id', accommodationId)
        .eq('is_featured', true);
      if (clearError) throw new Error(clearError.message);
      const { error: setError } = await admin
        .from('accommodation_images')
        .update({ is_featured: true })
        .eq('id', imageId);
      if (setError) throw new Error(setError.message);
      const { error: linkError } = await admin
        .from('accommodations')
        .update({ featured_image_id: imageId })
        .eq('id', accommodationId);
      if (linkError) throw new Error(linkError.message);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true });
    }

    if (action === 'reorderImages') {
      const accommodationId = text(body.accommodationId);
      const orderedIds = Array.isArray(body.orderedIds)
        ? body.orderedIds.filter((value): value is string => typeof value === 'string' && value.length > 0)
        : [];
      if (!accommodationId || orderedIds.length === 0) return badRequest('accommodationId and orderedIds are required.');
      for (let index = 0; index < orderedIds.length; index += 1) {
        const { error } = await admin
          .from('accommodation_images')
          .update({ sort_order: index })
          .eq('id', orderedIds[index])
          .eq('accommodation_id', accommodationId);
        if (error) throw new Error(error.message);
      }
      revalidateTag('accommodations');
      return NextResponse.json({ success: true });
    }

    if (action === 'deleteImage') {
      const imageId = text(body.imageId);
      if (!imageId) return badRequest('imageId is required.');
      const { data: image, error: lookupError } = await admin
        .from('accommodation_images')
        .select('storage_path')
        .eq('id', imageId)
        .maybeSingle();
      if (lookupError) throw new Error(lookupError.message);
      if (!image) return badRequest('Image not found.');
      const { error } = await admin.from('accommodation_images').delete().eq('id', imageId);
      if (error) throw new Error(error.message);
      await admin.storage.from('bahari-media').remove([String(image.storage_path)]);
      revalidateTag('accommodations');
      return NextResponse.json({ success: true });
    }

    return badRequest('Unknown action.');
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Accommodation update failed' },
      { status: 500 },
    );
  }
}
