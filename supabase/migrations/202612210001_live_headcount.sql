-- Live Attendance Headcount tracking for large services, conventions, and multi-usher counting zones.

create table if not exists public.attendance_headcounts (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  zone_name text not null default 'Main Sanctuary',
  adult_males integer not null default 0 check (adult_males >= 0),
  adult_females integer not null default 0 check (adult_females >= 0),
  male_children integer not null default 0 check (male_children >= 0),
  female_children integer not null default 0 check (female_children >= 0),
  is_finalized boolean not null default false,
  finalized_at timestamptz,
  finalized_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_by_name text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(church_id, event_id, zone_name)
);

create index if not exists idx_attendance_headcounts_event
  on public.attendance_headcounts(church_id, event_id);

alter table public.attendance_headcounts enable row level security;

drop policy if exists "attendance_headcounts_select_church" on public.attendance_headcounts;
create policy "attendance_headcounts_select_church"
on public.attendance_headcounts for select
to authenticated
using (church_id = public.current_church_id());

drop policy if exists "attendance_headcounts_insert_church" on public.attendance_headcounts;
create policy "attendance_headcounts_insert_church"
on public.attendance_headcounts for insert
to authenticated
with check (church_id = public.current_church_id());

drop policy if exists "attendance_headcounts_update_church" on public.attendance_headcounts;
create policy "attendance_headcounts_update_church"
on public.attendance_headcounts for update
to authenticated
using (church_id = public.current_church_id())
with check (church_id = public.current_church_id());

create or replace function public.adjust_attendance_headcount(
  p_church_id uuid,
  p_event_id uuid,
  p_zone_name text,
  p_adult_males_delta integer default 0,
  p_adult_females_delta integer default 0,
  p_male_children_delta integer default 0,
  p_female_children_delta integer default 0,
  p_user_id uuid default null,
  p_user_name text default null
)
returns public.attendance_headcounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.attendance_headcounts;
begin
  insert into public.attendance_headcounts (
    church_id,
    event_id,
    zone_name,
    adult_males,
    adult_females,
    male_children,
    female_children,
    updated_by,
    updated_by_name,
    version,
    updated_at
  )
  values (
    p_church_id,
    p_event_id,
    coalesce(nullif(trim(p_zone_name), ''), 'Main Sanctuary'),
    greatest(0, p_adult_males_delta),
    greatest(0, p_adult_females_delta),
    greatest(0, p_male_children_delta),
    greatest(0, p_female_children_delta),
    p_user_id,
    p_user_name,
    1,
    now()
  )
  on conflict (church_id, event_id, zone_name) do update
  set
    adult_males = greatest(0, attendance_headcounts.adult_males + p_adult_males_delta),
    adult_females = greatest(0, attendance_headcounts.adult_females + p_adult_females_delta),
    male_children = greatest(0, attendance_headcounts.male_children + p_male_children_delta),
    female_children = greatest(0, attendance_headcounts.female_children + p_female_children_delta),
    updated_by = coalesce(p_user_id, attendance_headcounts.updated_by),
    updated_by_name = coalesce(p_user_name, attendance_headcounts.updated_by_name),
    version = attendance_headcounts.version + 1,
    updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;
