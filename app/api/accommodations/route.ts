import { NextRequest, NextResponse } from 'next/server';
import { getSafariAccommodations } from '@/lib/accommodation-service';
import { normalizeLocale } from '@/lib/locale-content';

/**
 * GET /api/accommodations?safari=<slug>&locale=<locale>
 *
 * Returns the lodges linked to a safari (included / alternative /
 * premium upgrade) with their verified photographs. Public and read-only:
 * only active accommodation whose images are verification_status='verified'
 * is ever returned. Returns an empty list when nothing is linked, so the
 * detail page can fall back to its existing lodge name display.
 */
export async function GET(req: NextRequest) {
  try {
    const params = new URL(req.url).searchParams;
    const safariSlug = (params.get('safari') || '').trim();
    if (!safariSlug) {
      return NextResponse.json(
        { success: false, error: 'Missing safari slug' },
        { status: 400 },
      );
    }
    const locale = normalizeLocale(params.get('locale') ?? undefined);
    const accommodations = await getSafariAccommodations(safariSlug, locale);
    return NextResponse.json({ success: true, accommodations });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Failed to load accommodation' },
      { status: 500 },
    );
  }
}
