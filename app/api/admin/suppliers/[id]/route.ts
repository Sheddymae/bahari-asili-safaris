import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';
import { logAdminAction } from '@/lib/audit-log';
import { getClientIp } from '@/lib/rate-limit';
import type { AdminRole } from '@/lib/admin-auth';

type RouteContext = { params: Promise<{ id: string }> };

const CATEGORIES = ['hotel', 'lodge', 'camp', 'transfer', 'excursion', 'safari_operator', 'airline', 'other'];
const CURRENCIES = ['USD', 'KES', 'EUR', 'GBP'];
const SERVICE_TYPES = ['safari', 'excursion', 'transfer', 'hotel', 'package', 'other'];
const UNITS = ['per_person', 'per_night', 'per_vehicle', 'per_trip', 'per_group', 'per_day'];

function text(value: unknown, max = 500): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from('suppliers')
      .select('*, supplier_services(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Supplier fetch error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to load the supplier.' }, { status: 500 });
    }
    if (!data) return NextResponse.json({ success: false, error: 'Supplier not found.' }, { status: 404 });

    const { data: linked } = await admin
      .from('reservation_items')
      .select('id, booking_id, title, service_type, supplier_cost, supplier_currency, supplier_confirmation_status, bookings(booking_ref, arrival_date, first_name, last_name)')
      .eq('supplier_id', id)
      .order('created_at', { ascending: false })
      .limit(50);

    return NextResponse.json({ success: true, supplier: data, reservations: linked || [] });
  } catch (err) {
    console.error('Supplier detail route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();
    const body = await req.json().catch(() => ({}));

    // Service-level operations are nested here so the supplier record and its
    // catalogue share one authorisation check.
    if (body.action === 'add_service' || body.action === 'update_service' || body.action === 'remove_service') {
      return handleServiceAction(admin, id, body, session, req);
    }

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) {
      const name = text(body.name, 200);
      if (!name) return NextResponse.json({ success: false, error: 'Supplier name cannot be empty.' }, { status: 400 });
      updates.name = name;
    }
    if (body.category !== undefined && CATEGORIES.includes(String(body.category))) updates.category = String(body.category);
    if (body.default_currency !== undefined && CURRENCIES.includes(String(body.default_currency))) {
      updates.default_currency = String(body.default_currency);
    }
    for (const field of ['contact_name', 'email', 'phone', 'whatsapp', 'website', 'address', 'country', 'payment_terms', 'availability_notes', 'internal_notes'] as const) {
      if (body[field] !== undefined) updates[field] = text(body[field], 2000);
    }
    if (body.active !== undefined) updates.active = Boolean(body.active);

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'Nothing to update.' }, { status: 400 });
    }

    const { data, error } = await admin
      .from('suppliers')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ success: false, error: 'A supplier with that name already exists.' }, { status: 409 });
      }
      console.error('Supplier update error:', error.message, error.details);
      return NextResponse.json({ success: false, error: 'Failed to update the supplier.' }, { status: 500 });
    }
    if (!data) return NextResponse.json({ success: false, error: 'Supplier not found.' }, { status: 404 });

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'supplier_change',
      targetType: 'supplier',
      targetId: id,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'update', fields: Object.keys(updates) },
    });

    return NextResponse.json({ success: true, supplier: data });
  } catch (err) {
    console.error('Supplier update route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  const { id } = await params;

  try {
    const admin = getSupabaseAdmin();

    // Suppliers referenced by a reservation are deactivated, not deleted, so
    // historical cost records keep their provenance.
    const { count } = await admin
      .from('reservation_items')
      .select('id', { count: 'exact', head: true })
      .eq('supplier_id', id);

    if ((count ?? 0) > 0) {
      const { data, error } = await admin
        .from('suppliers')
        .update({ active: false })
        .eq('id', id)
        .select()
        .maybeSingle();
      if (error) return NextResponse.json({ success: false, error: 'Failed to archive the supplier.' }, { status: 500 });
      return NextResponse.json({
        success: true,
        archived: true,
        supplier: data,
        message: 'This supplier is linked to reservations, so it was deactivated instead of deleted.',
      });
    }

    const { error } = await admin.from('suppliers').delete().eq('id', id);
    if (error) {
      console.error('Supplier delete error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to delete the supplier.' }, { status: 500 });
    }

    await logAdminAction({
      username: session.username,
      role: session.role,
      action: 'supplier_change',
      targetType: 'supplier',
      targetId: id,
      ip: getClientIp(req),
      userAgent: req.headers.get('user-agent') || undefined,
      metadata: { operation: 'delete' },
    });

    return NextResponse.json({ success: true, deleted: true });
  } catch (err) {
    console.error('Supplier delete route error:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong.' }, { status: 500 });
  }
}

async function handleServiceAction(
  admin: ReturnType<typeof getSupabaseAdmin>,
  supplierId: string,
  body: Record<string, unknown>,
  session: { username: string; role: AdminRole },
  req: NextRequest,
) {
  const action = String(body.action);

  if (action === 'add_service') {
    const name = text(body.name, 200);
    if (!name) return NextResponse.json({ success: false, error: 'Service name is required.' }, { status: 400 });
    const serviceType = SERVICE_TYPES.includes(String(body.service_type)) ? String(body.service_type) : 'other';
    const unit = UNITS.includes(String(body.unit)) ? String(body.unit) : 'per_person';
    const currency = CURRENCIES.includes(String(body.currency)) ? String(body.currency) : 'USD';
    const price = body.wholesale_price === '' || body.wholesale_price == null ? null : Number(body.wholesale_price);
    if (price != null && (!Number.isFinite(price) || price < 0)) {
      return NextResponse.json({ success: false, error: 'Wholesale price must be zero or more.' }, { status: 400 });
    }

    const { data, error } = await admin
      .from('supplier_services')
      .insert({
        supplier_id: supplierId,
        name,
        service_type: serviceType,
        unit,
        wholesale_price: price,
        currency,
        availability_notes: text(body.availability_notes, 1000),
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Supplier service create error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to add the service.' }, { status: 500 });
    }
    return NextResponse.json({ success: true, service: data });
  }

  if (action === 'update_service') {
    const serviceId = Number(body.service_id);
    if (!Number.isFinite(serviceId)) {
      return NextResponse.json({ success: false, error: 'A valid service id is required.' }, { status: 400 });
    }
    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) {
      const name = text(body.name, 200);
      if (!name) return NextResponse.json({ success: false, error: 'Service name cannot be empty.' }, { status: 400 });
      updates.name = name;
    }
    if (body.service_type !== undefined && SERVICE_TYPES.includes(String(body.service_type))) updates.service_type = String(body.service_type);
    if (body.unit !== undefined && UNITS.includes(String(body.unit))) updates.unit = String(body.unit);
    if (body.currency !== undefined && CURRENCIES.includes(String(body.currency))) updates.currency = String(body.currency);
    if (body.wholesale_price !== undefined) {
      const price = body.wholesale_price === '' || body.wholesale_price == null ? null : Number(body.wholesale_price);
      if (price != null && (!Number.isFinite(price) || price < 0)) {
        return NextResponse.json({ success: false, error: 'Wholesale price must be zero or more.' }, { status: 400 });
      }
      updates.wholesale_price = price;
    }
    if (body.availability_notes !== undefined) updates.availability_notes = text(body.availability_notes, 1000);
    if (body.active !== undefined) updates.active = Boolean(body.active);

    const { data, error } = await admin
      .from('supplier_services')
      .update(updates)
      .eq('id', serviceId)
      .eq('supplier_id', supplierId)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Supplier service update error:', error.message);
      return NextResponse.json({ success: false, error: 'Failed to update the service.' }, { status: 500 });
    }
    if (!data) return NextResponse.json({ success: false, error: 'Service not found.' }, { status: 404 });
    return NextResponse.json({ success: true, service: data });
  }

  const serviceId = Number(body.service_id);
  if (!Number.isFinite(serviceId)) {
    return NextResponse.json({ success: false, error: 'A valid service id is required.' }, { status: 400 });
  }
  const { error } = await admin
    .from('supplier_services')
    .delete()
    .eq('id', serviceId)
    .eq('supplier_id', supplierId);

  if (error) {
    console.error('Supplier service delete error:', error.message);
    return NextResponse.json({ success: false, error: 'Failed to remove the service.' }, { status: 500 });
  }

  await logAdminAction({
    username: session.username,
    role: session.role,
    action: 'supplier_change',
    targetType: 'supplier_service',
    targetId: serviceId,
    ip: getClientIp(req),
    userAgent: req.headers.get('user-agent') || undefined,
    metadata: { operation: 'remove_service', supplier_id: supplierId },
  });

  return NextResponse.json({ success: true, deleted: true });
}
