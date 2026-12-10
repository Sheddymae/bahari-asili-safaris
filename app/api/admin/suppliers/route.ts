import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';
import { logAdminAction } from '@/lib/audit-log';
import { getClientIp } from '@/lib/rate-limit';

const CATEGORIES = ['hotel', 'lodge', 'camp', 'transfer', 'excursion', 'safari_operator', 'airline', 'other'];
const CURRENCIES = ['USD', 'KES', 'EUR', 'GBP'];

function text(value: unknown, max = 500): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();

  try {
    const admin = getSupabaseAdmin();
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get('search') || '').trim();
    const category = searchParams.get('category') || '';
    const includeInactive = searchParams.get('include_inactive') === '1';

    let query = admin
      .from('suppliers')
      .select('*, supplier_services(id, name, service_type, unit, wholesale_price, currency, active)')
      .order('name', { ascending: true });

    if (category && CATEGORIES.includes(category)) query = query.eq('category', category);
    if (!includeInactive) query = query.eq('active', true);
    if (search) {
      const like = `%${search}%`;
      query = query.or([`name.ilike.${like}`, `email.ilike.${like}`, `contact_name.ilike.${like}`].join(','));
    }

    const { data, error } = await query;
    if (error) {
      console.error('Suppliers list error:', error.message, error.details);
      return NextResponse.json({ success: false, error: 'Failed to load suppliers.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, suppliers: data || [] });
  } catch (err) {
    console.error('Suppliers route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();

  try {
    const admin = getSupabaseAdmin();
    const body = await req.json().catch(() => ({}));
    const name = text(body.name, 200);
    if (!name) {
      return NextResponse.json({ success: false, error: 'Supplier name is required.' }, { status: 400 });
    }

    const category = CATEGORIES.includes(String(body.category)) ? String(body.category) : 'other';
    const currency = CURRENCIES.includes(String(body.default_currency))
      ? String(body.default_currency)
      : 'USD';

    const { data, error } = await admin
      .from('suppliers')
      .insert({
        name,
        category,
        contact_name: text(body.contact_name, 200),
        email: text(body.email, 200),
        phone: text(body.phone, 60),
        whatsapp: text(body.whatsapp, 60),
        website: text(body.website, 300),
        address: text(body.address, 400),
        country: text(body.country, 120),
        default_currency: currency,
        payment_terms: text(body.payment_terms, 1000),
        availability_notes: text(body.availability_notes, 1000),
        internal_notes: text(body.internal_notes, 2000),
        active: body.active === undefined ? true : Boolean(body.active),
      })
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ success: false, error: 'A supplier with that name already exists.' }, { status: 409 });
      }
      console.error('Supplier create error:', error.message, error.details);
      return NextResponse.json({ success: false, error: 'Failed to create the supplier.' }, { status: 500 });
    }

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'supplier_change',
      targetType: 'supplier',
      targetId: data?.id,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'create', name },
    });

    return NextResponse.json({ success: true, supplier: data });
  } catch (err) {
    console.error('Supplier create route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
