-- Audit trail for project activity history.
create table if not exists public.project_activity (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  detail text not null,
  entity_type text,
  entity_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists project_activity_project_created_idx on public.project_activity(project_id, created_at desc);
alter table public.project_activity enable row level security;
drop policy if exists "participants view project activity" on public.project_activity;
create policy "participants view project activity" on public.project_activity for select to authenticated
  using (public.can_access_project(project_id));
drop policy if exists "participants create project activity" on public.project_activity;
create policy "participants create project activity" on public.project_activity for insert to authenticated
  with check (actor_id = auth.uid() and public.can_access_project(project_id));

notify pgrst, 'reload schema';
