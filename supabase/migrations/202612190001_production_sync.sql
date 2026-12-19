-- Production sync migration for multi-device QR attendance, visitor DOB, and cross-device staff invites.

alter table public.visitors
  add column if not exists date_of_birth date;

alter table public.attendance
  add column if not exists check_in_method text default 'manual';

alter table public.profiles
  add column if not exists email text;

alter table public.profiles
  add column if not exists role_label text;

alter table public.profiles
  add column if not exists allowed_views text[] default '{}';

create table if not exists public.staff_invites (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  church_id uuid not null references public.churches(id) on delete cascade,
  church_name text,
  full_name text not null,
  email text,
  phone text,
  role text not null,
  allowed_views text[] not null default '{}',
  invite_url text,
  status text not null default 'Invited',
  accepted_user_id uuid references auth.users(id) on delete set null,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create index if not exists idx_staff_invites_church on public.staff_invites(church_id);
create index if not exists idx_staff_invites_code on public.staff_invites(invite_code);

alter table public.staff_invites enable row level security;

drop policy if exists "staff_invites_select_church" on public.staff_invites;
create policy "staff_invites_select_church"
on public.staff_invites for select
to authenticated
using (church_id = public.current_church_id());

drop policy if exists "staff_invites_insert_admin" on public.staff_invites;
create policy "staff_invites_insert_admin"
on public.staff_invites for insert
to authenticated
with check (
  church_id = public.current_church_id()
  and public.current_profile_role() in ('admin', 'pastor')
);

drop policy if exists "staff_invites_update_admin" on public.staff_invites;
create policy "staff_invites_update_admin"
on public.staff_invites for update
to authenticated
using (
  church_id = public.current_church_id()
  and public.current_profile_role() in ('admin', 'pastor')
)
with check (church_id = public.current_church_id());

drop policy if exists "staff_invites_delete_admin" on public.staff_invites;
create policy "staff_invites_delete_admin"
on public.staff_invites for delete
to authenticated
using (
  church_id = public.current_church_id()
  and public.current_profile_role() in ('admin', 'pastor')
);
