-- User approval and many-to-many advisor migration.
-- Run in the Supabase SQL editor after backing up production data.

alter table public.profiles
  add column if not exists approval_status text not null default 'PENDING',
  add column if not exists reviewed_by uuid references public.profiles(id),
  add column if not exists reviewed_at timestamptz,
  add column if not exists rejection_reason text;

alter table public.profiles alter column role drop not null;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role is null or role in ('STUDENT', 'ADVISOR', 'ADMIN'));
alter table public.profiles drop constraint if exists profiles_approval_status_check;
alter table public.profiles add constraint profiles_approval_status_check
  check (approval_status in ('PENDING', 'APPROVED', 'REJECTED'));

-- Do not trust role/status values supplied in auth user metadata at sign-up.
-- This runs before an existing auth.users -> profiles trigger inserts the profile row.
create or replace function public.force_new_profile_pending()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.role := null;
  new.approval_status := 'PENDING';
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.rejection_reason := null;
  return new;
end;
$$;
drop trigger if exists force_new_profile_pending_trigger on public.profiles;
create trigger force_new_profile_pending_trigger
  before insert on public.profiles
  for each row execute procedure public.force_new_profile_pending();

create table if not exists public.project_advisors (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  advisor_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (project_id, advisor_id)
);
create index if not exists project_advisors_advisor_id_idx on public.project_advisors(advisor_id);

-- Keep existing relationships before removing the one-advisor column.
insert into public.project_advisors (project_id, advisor_id)
select id, advisor_id from public.projects where advisor_id is not null
on conflict (project_id, advisor_id) do nothing;
alter table public.projects drop column if exists advisor_id;

-- Only an approved advisor may be assigned to a project.
create or replace function public.validate_project_advisor()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = new.advisor_id and role = 'ADVISOR' and approval_status = 'APPROVED'
  ) then
    raise exception 'Advisor must be an approved ADVISOR account';
  end if;
  return new;
end;
$$;
drop trigger if exists validate_project_advisor_trigger on public.project_advisors;
create trigger validate_project_advisor_trigger
  before insert or update of advisor_id on public.project_advisors
  for each row execute procedure public.validate_project_advisor();

-- Helper used by RLS policies. SECURITY DEFINER prevents recursive profile policies.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN' and approval_status = 'APPROVED');
$$;

alter table public.profiles enable row level security;
alter table public.project_advisors enable row level security;

drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "users view own profile" on public.profiles;
create policy "users view own profile" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "approved users view approved advisors" on public.profiles;
create policy "approved users view approved advisors" on public.profiles for select to authenticated
  using (role = 'ADVISOR' and approval_status = 'APPROVED');

drop policy if exists "project participants view advisors" on public.project_advisors;
create policy "project participants view advisors" on public.project_advisors for select to authenticated
  using (public.is_admin() or advisor_id = auth.uid() or exists (
    select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()
  ) or exists (
    select 1 from public.project_members pm where pm.project_id = project_id and pm.user_id = auth.uid()
  ));
drop policy if exists "project creators manage advisors" on public.project_advisors;
create policy "project creators manage advisors" on public.project_advisors for all to authenticated
  using (public.is_admin() or exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.projects p where p.id = project_id and p.creator_id = auth.uid()));

-- IMPORTANT: bootstrap the first administrator manually, once:
-- update public.profiles set role = 'ADMIN', approval_status = 'APPROVED'
-- where email = 'your-admin-email@example.com';
