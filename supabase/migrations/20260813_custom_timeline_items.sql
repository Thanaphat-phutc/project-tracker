-- Allows each project timeline item to have a custom visible title and order.
alter table public.project_phases
  add column if not exists title text,
  add column if not exists sort_order integer;

-- Custom timeline items may share the same legacy enum phase value.
-- The visible title now distinguishes each item instead.
alter table public.project_phases
  drop constraint if exists project_phases_project_id_phase_key;

-- Keep the original phase names as titles for existing data.
update public.project_phases
set title = initcap(replace(phase::text, '_', ' '))
where title is null;

with ordered_phases as (
  select id, row_number() over (
    partition by project_id
    order by phase, id
  ) - 1 as new_sort_order
  from public.project_phases
  where sort_order is null
)
update public.project_phases phases
set sort_order = ordered_phases.new_sort_order
from ordered_phases
where phases.id = ordered_phases.id;

-- Shared Kanban columns for each project.
create table if not exists public.project_board_columns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  status text not null default 'TODO' check (status in ('TODO', 'IN_PROGRESS', 'REVIEW', 'DONE')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (project_id, position)
);

alter table public.tasks add column if not exists column_id uuid references public.project_board_columns(id) on delete set null;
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
