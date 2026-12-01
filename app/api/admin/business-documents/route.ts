import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/admin-api';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { businessDocumentTemplates } from '@/lib/business-document-templates';

export const dynamic = 'force-dynamic';

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();

  try {
    const admin = getSupabaseAdmin();
    const seeds = businessDocumentTemplates.map((item) => ({
      reference: item.reference,
      title: item.title,
      category: item.category,
      content: item.content,
      review_required: item.reviewRequired,
      is_template: true,
      status: 'active',
      version: 1,
      created_by: session.username,
      updated_by: session.username,
    }));
    const { error: seedError } = await admin.from('business_documents')
      .upsert(seeds, { onConflict: 'reference', ignoreDuplicates: true });
    if (seedError) throw seedError;

    const { data, error } = await admin.from('business_documents')
      .select('id,reference,title,category,content,review_required,is_template,status,version,created_at,updated_at,updated_by')
      .eq('status', 'active')
      .order('category', { ascending: true })
      .order('title', { ascending: true });
    if (error) throw error;
    return NextResponse.json({ success: true, documents: data || [] }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Business document list error:', error);
    return fail('Could not load the business document library. Check that the latest Supabase migration has been applied.', 500);
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  try {
    const body = await req.json();
    const title = String(body.title || '').trim().slice(0, 180);
    const content = String(body.content || '').slice(0, 60000);
    const category = String(body.category || 'General').trim().slice(0, 80);
    if (!title || !content.trim()) return fail('A title and document content are required.');
    const admin = getSupabaseAdmin();
    const reference = `BAS-CUSTOM-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await admin.from('business_documents').insert({
      reference, title, category, content, review_required: Boolean(body.review_required),
      is_template: false, status: 'active', version: 1, created_by: session.username, updated_by: session.username,
    }).select('*').single();
    if (error) throw error;
    return NextResponse.json({ success: true, document: data }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Business document create error:', error);
    return fail('Could not create the document.', 500);
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  try {
    const body = await req.json();
    const id = String(body.id || '');
    const title = String(body.title || '').trim().slice(0, 180);
    const content = String(body.content || '').slice(0, 60000);
    const category = String(body.category || 'General').trim().slice(0, 80);
    if (!id || !title || !content.trim()) return fail('Document ID, title and content are required.');
    const admin = getSupabaseAdmin();
    const { data: current, error: readError } = await admin.from('business_documents').select('version').eq('id', id).maybeSingle();
    if (readError) throw readError;
    if (!current) return fail('Document not found.', 404);
    const { data, error } = await admin.from('business_documents').update({
      title, content, category, review_required: Boolean(body.review_required),
      version: Number(current.version || 1) + 1, updated_by: session.username, updated_at: new Date().toISOString(),
    }).eq('id', id).select('*').single();
    if (error) throw error;
    return NextResponse.json({ success: true, document: data }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Business document update error:', error);
    return fail('Could not save document changes.', 500);
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return unauthorizedAdminResponse();
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return fail('Document ID is required.');
    const admin = getSupabaseAdmin();
    const { error } = await admin.from('business_documents').update({
      status: 'archived', updated_by: session.username, updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Business document archive error:', error);
    return fail('Could not archive document.', 500);
  }
}
