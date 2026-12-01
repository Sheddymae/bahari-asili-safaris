-- Private, admin-managed company document library for Bahari Asili Safaris.
-- Admin API uses the server-only Supabase service role after verifying the signed admin session.
begin;

create table if not exists public.business_documents (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  title text not null,
  category text not null default 'General',
  content text not null default '',
  review_required boolean not null default false,
  is_template boolean not null default true,
  status text not null default 'active' check (status in ('active','archived')),
  version integer not null default 1 check (version >= 1),
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_business_documents_status_category
  on public.business_documents(status, category, title);

alter table public.business_documents enable row level security;
revoke all on table public.business_documents from anon, authenticated;
grant all on table public.business_documents to service_role;

comment on table public.business_documents is
  'Private internal company document library. Access only through authenticated admin API using service role.';

commit;
notify pgrst, 'reload schema';
