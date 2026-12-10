-- Itinerary route-map support:
--  1. route_cache: server-side road-geometry cache for /api/route-geometry.
--     Rows are written/read only with the service-role key; RLS is enabled
--     with no client policies and client grants revoked.
--  2. safari_programs.start_key / end_key: locale-independent route bases.
--  3. Best-effort backfill of `locationKey` into each program day's JSONB
--     from its (English) title. Days that still do not match keep resolving
--     at runtime via alias match and previous-day carry-forward.

create table if not exists public.route_cache (
  hash text primary key,
  segments jsonb not null,
  status text not null default 'road' check (status in ('road', 'partial', 'fallback')),
  created_at timestamptz not null default now()
);

alter table public.route_cache enable row level security;
revoke all on table public.route_cache from anon, authenticated;

alter table public.safari_programs add column if not exists start_key text;
alter table public.safari_programs add column if not exists end_key text;

-- Backfill day locationKey from English titles (best effort).
do $$
declare
  program_row record;
  day_row record;
  matched_key text;
  new_itinerary jsonb;
begin
  for program_row in
    select slug, locale, itinerary from public.safari_programs
    where itinerary is not null and jsonb_typeof(itinerary) = 'array' and jsonb_array_length(itinerary) > 0
  loop
    new_itinerary := '[]'::jsonb;
    for day_row in
      select elem, ord from jsonb_array_elements(program_row.itinerary) with ordinality as t(elem, ord)
    loop
      matched_key := case
        when coalesce(day_row.elem ->> 'title', '') ilike '%→ watamu%' then 'watamu'
        when coalesce(day_row.elem ->> 'title', '') ilike '%→ mombasa%' then 'mombasa'
        when coalesce(day_row.elem ->> 'title', '') ilike '%→ nairobi%' then 'nairobi'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%masai mara%' then 'masai-mara'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%maasai mara%' then 'masai-mara'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%tsavo east%' then 'tsavo-east'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%tsavo west%' then 'tsavo-west'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%amboseli%' then 'amboseli'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%lake nakuru%' then 'lake-nakuru'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%naivasha%' then 'lake-naivasha'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%samburu%' then 'samburu'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%taita%' then 'taita-hills'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%ol pejeta%' then 'ol-pejeta'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%bogoria%' then 'lake-bogoria'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%hell%gate%' then 'hells-gate'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%meru%' then 'meru'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%watamu%' then 'watamu'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%malindi%' then 'malindi'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%mombasa%' then 'mombasa'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%diani%' then 'diani'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%lamu%' then 'lamu'
        when (coalesce(day_row.elem ->> 'title', '') || ' ' || coalesce(day_row.elem ->> 'overnight', '')) ilike '%nairobi%' then 'nairobi'
        else null
      end;

      if matched_key is not null and coalesce(day_row.elem ->> 'locationKey', '') = '' then
        day_row.elem := day_row.elem || jsonb_build_object('locationKey', matched_key);
      end if;

      new_itinerary := new_itinerary || jsonb_build_array(day_row.elem);
    end loop;

    update public.safari_programs
       set itinerary = new_itinerary
     where slug = program_row.slug and locale = program_row.locale;
  end loop;
end $$;
