-- Lock down public.attempts so grades cannot be forged.
--
-- Before this migration `authenticated` held direct INSERT/UPDATE/DELETE on
-- attempts, and the RLS policy only checked ownership (auth.uid() = user_id).
-- A signed-in user could therefore bypass the submit_attempt() grading RPC and
-- INSERT (or UPDATE) an attempt row with an arbitrary score_percent/passed,
-- defeating the server-side anti-cheat introduced in
-- 20260705093000_server_grading.sql.
--
-- After this migration submit_attempt() is the ONLY writer of attempts. It is
-- SECURITY DEFINER (owned by the migration role, which bypasses RLS), so it
-- keeps inserting regardless of the role grants below. Clients keep SELECT so
-- they can still read their own attempt history and results.

revoke insert, update, delete on public.attempts from authenticated;

drop policy "Users can do anything with their own attempts" on public.attempts;

create policy "Users can read their own attempts"
  on public.attempts for select
  using (auth.uid() = user_id);
