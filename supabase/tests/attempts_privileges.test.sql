-- Regression guard for the "clients can forge attempt scores" fix
-- (20260706120000_lock_down_attempts.sql). submit_attempt() must be the only
-- writer of public.attempts; the `authenticated` role must not hold direct
-- write grants, and only a SELECT policy should remain.
--
-- Run with: pnpm exec supabase test db  (requires a local Supabase stack).
-- This is the first test under supabase/tests and seeds the DB test harness
-- tracked in the "Supabase integration tests" issue.

begin;
select plan(5);

-- The anti-cheat design routes all writes through the SECURITY DEFINER
-- submit_attempt() RPC. A direct client write must be impossible.
select ok(
  not has_table_privilege('authenticated', 'public.attempts', 'INSERT'),
  'authenticated cannot INSERT into attempts'
);
select ok(
  not has_table_privilege('authenticated', 'public.attempts', 'UPDATE'),
  'authenticated cannot UPDATE attempts'
);
select ok(
  not has_table_privilege('authenticated', 'public.attempts', 'DELETE'),
  'authenticated cannot DELETE attempts'
);

-- Clients still need to read their own attempt history / results.
select ok(
  has_table_privilege('authenticated', 'public.attempts', 'SELECT'),
  'authenticated can still SELECT attempts'
);

-- The write lockdown must not be silently reintroduced via a FOR ALL policy:
-- exactly one policy, and it must be SELECT-only.
select is(
  (
    select array_agg(cmd order by cmd)
    from pg_policies
    where schemaname = 'public' and tablename = 'attempts'
  ),
  array['SELECT']::text[],
  'attempts has only a SELECT RLS policy'
);

select * from finish();
rollback;
