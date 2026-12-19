-- Reset only the test milestone before running the review flow again.
-- Target project: ระบบบริหารและติดตามความก้าวหน้าโครงงานนักศึกษา
-- Target milestone: บทที่2
begin;

with target as (
  select m.id
  from public.project_milestones m
  join public.projects p on p.id = m.project_id
  where p.title = 'ระบบบริหารและติดตามความก้าวหน้าโครงงานนักศึกษา'
    and m.title = 'บทที่2'
)
delete from public.milestone_feedback f
using target
where f.milestone_id = target.id;

with target as (
  select m.id
  from public.project_milestones m
  join public.projects p on p.id = m.project_id
  where p.title = 'ระบบบริหารและติดตามความก้าวหน้าโครงงานนักศึกษา'
    and m.title = 'บทที่2'
)
delete from public.milestone_submissions s
using target
where s.milestone_id = target.id;

update public.project_milestones m
set status = 'PENDING', updated_at = now()
from public.projects p
where m.project_id = p.id
  and p.title = 'ระบบบริหารและติดตามความก้าวหน้าโครงงานนักศึกษา'
  and m.title = 'บทที่2';

commit;

notify pgrst, 'reload schema';
