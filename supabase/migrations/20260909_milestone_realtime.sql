-- Make review changes visible to open student sessions immediately.
do $$
begin
  alter publication supabase_realtime add table public.project_milestones;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.milestone_submissions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.milestone_feedback;
exception when duplicate_object then null;
end $$;

notify pgrst, 'reload schema';
