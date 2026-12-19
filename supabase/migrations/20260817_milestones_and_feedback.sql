-- Academic milestones, submissions, and advisor review feedback.
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text,
  due_date date not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'SUBMITTED', 'REVISION_REQUIRED', 'APPROVED')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.milestone_submissions (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.project_milestones(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id),
  submission_url text not null,
  note text,
  submitted_at timestamptz not null default now()
);

alter table public.milestone_submissions add column if not exists version text not null default 'v1.0';

create table if not exists public.milestone_feedback (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.project_milestones(id) on delete cascade,
  advisor_id uuid not null references public.profiles(id),
  content text not null check (char_length(trim(content)) > 0),
  decision text not null check (decision in ('APPROVED', 'REVISION_REQUIRED')),
  created_at timestamptz not null default now()
);

create index if not exists project_milestones_project_id_idx on public.project_milestones(project_id);
create index if not exists milestone_submissions_milestone_id_idx on public.milestone_submissions(milestone_id);
create index if not exists milestone_feedback_milestone_id_idx on public.milestone_feedback(milestone_id);

insert into storage.buckets (id, name, public)
values ('milestone-files', 'milestone-files', true)
on conflict (id) do nothing;

drop policy if exists "authenticated users upload milestone files" on storage.objects;
create policy "authenticated users upload milestone files" on storage.objects for insert to authenticated
  with check (bucket_id = 'milestone-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "anyone views milestone files" on storage.objects;
create policy "anyone views milestone files" on storage.objects for select to public
  using (bucket_id = 'milestone-files');

alter table public.project_milestones enable row level security;
alter table public.milestone_submissions enable row level security;
alter table public.milestone_feedback enable row level security;

-- Project creator, members, assigned advisors, and admins can view milestones.
create or replace function public.can_access_project(target_project_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.projects where id = target_project_id and creator_id = auth.uid())
    or exists (select 1 from public.project_members where project_id = target_project_id and user_id = auth.uid())
    or exists (select 1 from public.project_advisors where project_id = target_project_id and advisor_id = auth.uid());
$$;

create policy "participants view milestones" on public.project_milestones for select to authenticated using (public.can_access_project(project_id));
create policy "students manage milestones" on public.project_milestones for all to authenticated
  using (public.is_admin() or exists (select 1 from public.projects where id = project_id and creator_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.projects where id = project_id and creator_id = auth.uid()));
create policy "participants view submissions" on public.milestone_submissions for select to authenticated using (exists (select 1 from public.project_milestones where id = milestone_id and public.can_access_project(project_id)));
create policy "students submit milestones" on public.milestone_submissions for insert to authenticated with check (submitted_by = auth.uid() and exists (select 1 from public.project_milestones where id = milestone_id and public.can_access_project(project_id)));
create policy "participants view feedback" on public.milestone_feedback for select to authenticated using (exists (select 1 from public.project_milestones where id = milestone_id and public.can_access_project(project_id)));
create policy "assigned advisors give feedback" on public.milestone_feedback for insert to authenticated with check (advisor_id = auth.uid() and exists (select 1 from public.project_milestones m join public.project_advisors pa on pa.project_id = m.project_id where m.id = milestone_id and pa.advisor_id = auth.uid()));
