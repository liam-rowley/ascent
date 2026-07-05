-- Ascent initial schema: profiles, quizzes, attempts.
-- Quiz content is stored as the canonical JSON payload (see @ascent/core) in
-- `quizzes.content`; attempts capture per-question answers + a grading snapshot.

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, created automatically by trigger.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are readable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- quizzes: owned by a user; `content` holds the full canonical quiz object.
-- `title` is denormalized from content for cheap listing/sorting.
-- ---------------------------------------------------------------------------
create table public.quizzes (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.profiles (id) on delete cascade,
  title          text not null,
  is_public      boolean not null default false,
  schema_version text not null default '1',
  content        jsonb not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table public.quizzes enable row level security;

create index quizzes_owner_id_idx on public.quizzes (owner_id);
create index quizzes_public_idx on public.quizzes (is_public) where is_public;

create policy "Owners can do anything with their quizzes"
  on public.quizzes for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Public quizzes are readable by anyone"
  on public.quizzes for select
  using (is_public);

-- ---------------------------------------------------------------------------
-- attempts: a user's run of a quiz + grading snapshot.
-- ---------------------------------------------------------------------------
create table public.attempts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  quiz_id          uuid not null references public.quizzes (id) on delete cascade,
  started_at       timestamptz not null default now(),
  submitted_at     timestamptz,
  score_percent    numeric,
  passed           boolean,
  duration_seconds integer,
  answers          jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);

alter table public.attempts enable row level security;

create index attempts_user_id_idx on public.attempts (user_id);
create index attempts_quiz_id_idx on public.attempts (quiz_id);

create policy "Users can do anything with their own attempts"
  on public.attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Create a profile row whenever a new auth user is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep quizzes.updated_at fresh.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger quizzes_set_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Data API grants. New public entities are not auto-exposed to the API roles,
-- so grant explicitly; RLS policies above still constrain which rows are seen.
-- ---------------------------------------------------------------------------
grant select on public.profiles to anon, authenticated;
grant update on public.profiles to authenticated;

grant select on public.quizzes to anon, authenticated;
grant insert, update, delete on public.quizzes to authenticated;

grant select, insert, update, delete on public.attempts to authenticated;
