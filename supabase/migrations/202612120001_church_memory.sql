create extension if not exists pgcrypto;

create or replace function public.current_church_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select church_id
  from public.profiles
  where id = auth.uid()
  limit 1
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
  limit 1
$$;

create table if not exists public.church_meetings (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  title text not null,
  meeting_type text not null,
  meeting_date date not null,
  attendees text[] not null default '{}',
  notes text,
  is_confidential boolean not null default false,
  is_archived boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.church_decisions (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  meeting_id uuid references public.church_meetings(id) on delete restrict,
  title text not null,
  description text,
  date_made date not null default current_date,
  assigned_to_name text,
  department text,
  deadline date,
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Completed')),
  completion_notes text,
  completed_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.church_timeline (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  title text not null,
  description text,
  event_date date not null,
  category text not null check (category in ('Establishment','Leadership','Building Project','Anniversary','Initiative','Special Programme')),
  attachment_url text,
  attachment_name text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.church_documents (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  title text not null,
  document_type text not null check (document_type in ('Policy','Constitution','SOP','Department Guideline','Leadership Resource')),
  department text,
  file_name text not null,
  storage_path text not null,
  file_size bigint,
  mime_type text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leadership_handovers (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  outgoing_leader_name text not null,
  incoming_leader_name text not null,
  department_or_role text not null,
  outstanding_tasks text,
  ongoing_projects text,
  notes_and_recommendations text,
  handover_date date not null,
  status text not null default 'Pending' check (status in ('Pending','In Progress','Completed')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  report_data jsonb not null,
  generated_at timestamptz not null default now(),
  unique(church_id, week_start)
);

create index if not exists church_meetings_church_date_idx on public.church_meetings(church_id, meeting_date desc);
create index if not exists church_decisions_church_status_idx on public.church_decisions(church_id, status);
create index if not exists church_decisions_meeting_idx on public.church_decisions(meeting_id);
create index if not exists church_timeline_church_date_idx on public.church_timeline(church_id, event_date desc);
create index if not exists church_documents_church_type_idx on public.church_documents(church_id, document_type);
create index if not exists leadership_handovers_church_idx on public.leadership_handovers(church_id, handover_date desc);
create index if not exists weekly_reports_church_week_idx on public.weekly_reports(church_id, week_start desc);

alter table public.church_meetings enable row level security;
alter table public.church_decisions enable row level security;
alter table public.church_timeline enable row level security;
alter table public.church_documents enable row level security;
alter table public.leadership_handovers enable row level security;
alter table public.weekly_reports enable row level security;

create policy "church memory tenant select" on public.church_meetings for select to authenticated using (
  church_id = public.current_church_id()
  and (is_confidential = false or public.current_profile_role() in ('admin','pastor'))
);
create policy "church memory tenant insert" on public.church_meetings for insert to authenticated with check (
  church_id = public.current_church_id()
);
create policy "church memory tenant update" on public.church_meetings for update to authenticated using (
  church_id = public.current_church_id() and (is_confidential = false or public.current_profile_role() in ('admin','pastor'))
) with check (church_id = public.current_church_id());
create policy "church memory archive delete" on public.church_meetings for delete to authenticated using (
  church_id = public.current_church_id() and public.current_profile_role() = 'admin'
);

create policy "church decisions tenant select" on public.church_decisions for select to authenticated using (
  church_id = public.current_church_id()
);
create policy "church decisions tenant insert" on public.church_decisions for insert to authenticated with check (
  church_id = public.current_church_id()
);
create policy "church decisions tenant update" on public.church_decisions for update to authenticated using (
  church_id = public.current_church_id()
) with check (church_id = public.current_church_id());
create policy "church decisions admin delete" on public.church_decisions for delete to authenticated using (
  church_id = public.current_church_id() and public.current_profile_role() = 'admin'
);

create policy "timeline tenant access" on public.church_timeline for all to authenticated using (church_id = public.current_church_id()) with check (church_id = public.current_church_id());
create policy "documents tenant access" on public.church_documents for all to authenticated using (church_id = public.current_church_id()) with check (church_id = public.current_church_id());
create policy "handovers tenant access" on public.leadership_handovers for all to authenticated using (church_id = public.current_church_id()) with check (church_id = public.current_church_id());
create policy "weekly reports tenant access" on public.weekly_reports for select to authenticated using (church_id = public.current_church_id());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'church-memory', 'church-memory', false, 10485760,
  array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "church memory storage tenant access" on storage.objects for all to authenticated
using (bucket_id = 'church-memory' and (storage.foldername(name))[1] = public.current_church_id()::text)
with check (bucket_id = 'church-memory' and (storage.foldername(name))[1] = public.current_church_id()::text);
