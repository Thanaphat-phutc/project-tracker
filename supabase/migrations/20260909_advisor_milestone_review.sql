-- Allow assigned advisors to update a milestone after reviewing a submission.
drop policy if exists "assigned advisors update milestone status" on public.project_milestones;
create policy "assigned advisors update milestone status" on public.project_milestones for update to authenticated
  using (exists (
    select 1 from public.project_advisors pa
    where pa.project_id = project_milestones.project_id and pa.advisor_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.project_advisors pa
    where pa.project_id = project_milestones.project_id and pa.advisor_id = auth.uid()
  ));

notify pgrst, 'reload schema';
