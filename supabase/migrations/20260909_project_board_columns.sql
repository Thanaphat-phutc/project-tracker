-- Shared Kanban columns for the existing project boards.
create table if not exists public.project_board_columns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  status text not null default 'TODO' check (status in ('TODO', 'IN_PROGRESS', 'REVIEW', 'DONE')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (project_id, position)
);

alter table public.tasks
  add column if not exists column_id uuid references public.project_board_columns(id) on delete set null;

create index if not exists project_board_columns_project_id_idx on public.project_board_columns(project_id);
create index if not exists tasks_column_id_idx on public.tasks(column_id);

alter table public.project_board_columns enable row level security;

drop policy if exists "project participants view board columns" on public.project_board_columns;
create policy "project participants view board columns" on public.project_board_columns for select to authenticated
  using (public.can_access_project(project_id));

drop policy if exists "project creators manage board columns" on public.project_board_columns;
create policy "project creators manage board columns" on public.project_board_columns for all to authenticated
  using (public.is_admin() or exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()));

notify pgrst, 'reload schema';
