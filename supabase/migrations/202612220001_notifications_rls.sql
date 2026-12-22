-- Ensure authenticated church members/staff can read and manage their own church notifications via RLS as well.

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_church" on public.notifications;
create policy "notifications_select_church"
on public.notifications for select
to authenticated
using (church_id = public.current_church_id());

drop policy if exists "notifications_insert_church" on public.notifications;
create policy "notifications_insert_church"
on public.notifications for insert
to authenticated
with check (church_id = public.current_church_id());

drop policy if exists "notifications_update_church" on public.notifications;
create policy "notifications_update_church"
on public.notifications for update
to authenticated
using (church_id = public.current_church_id())
with check (church_id = public.current_church_id());

drop policy if exists "notifications_delete_church" on public.notifications;
create policy "notifications_delete_church"
on public.notifications for delete
to authenticated
using (church_id = public.current_church_id());
