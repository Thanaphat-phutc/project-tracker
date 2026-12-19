# Supabase setup

Run `migrations/20260813_user_approval_and_project_advisors.sql` in the Supabase SQL Editor. It migrates existing `projects.advisor_id` data into `project_advisors`, then removes the old column.

Before enabling the system, replace the email in the final bootstrap statement and run it once to create the first approved `ADMIN`. New registrations must be created with `approval_status = 'PENDING'` and no role. Ensure the existing `auth.users` → `profiles` trigger ignores role fields from `raw_user_meta_data`; the client no longer submits them.
