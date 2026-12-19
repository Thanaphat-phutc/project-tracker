-- Approval may be submitted without a written comment.
alter table public.milestone_feedback
  drop constraint if exists milestone_feedback_content_check;

alter table public.milestone_feedback
  add constraint milestone_feedback_content_check
  check (decision = 'APPROVED' or char_length(trim(content)) > 0);

notify pgrst, 'reload schema';
