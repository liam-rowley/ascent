# Hooking up Supabase

Ascent's quiz app talks to Supabase for Postgres, Auth (email/password + Google),
row-level security, and the `SECURITY DEFINER` grading RPCs. This guide covers
both a **local** Supabase (for development) and a **hosted** project (for
staging/production).

The schema lives in `supabase/` (`config.toml`, `migrations/`, `seed.sql`) and is
applied the same way locally and remotely, so the two setups stay in sync.

## Prerequisites

- Node ≥ 20 and pnpm 9 (`corepack enable` picks up the version from
  `package.json`'s `packageManager` field)
- **Docker Desktop** (local Supabase only)
- The Supabase CLI — already a dev dependency, so run it with `pnpm exec supabase …`
- `pnpm install` has been run at the repo root

---

## Part 1 — Local Supabase (development)

### 1. Start the stack

```bash
pnpm db:start          # supabase start — Postgres + Auth + Studio via Docker
```

First run pulls images (a few minutes). Studio is at http://127.0.0.1:54323.

### 2. Grab the local URL + anon key

```bash
pnpm exec supabase status
```

Copy `API URL` and `anon key`.

### 3. Point the apps at local Supabase

Create `apps/quiz/.env` (and `apps/shell/.env` for the shared-session hub):

```bash
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<anon key from supabase status>
```

> `.env` files are gitignored. `.env.example` documents every variable.

### 4. Generate typed DB bindings

```bash
pnpm db:types          # writes packages/supabase/src/database.types.ts
```

Re-run this whenever you change a migration — it keeps the typed client and RPCs
(`list_public_quizzes`, `get_exam_quiz`, `submit_attempt`) in sync.

### 5. Run the app

```bash
pnpm dev:quiz          # http://localhost:5174
```

Sign up with email/password (local email confirmation is disabled, so you're
signed in immediately).

### Reset the database

```bash
pnpm db:reset          # re-runs every migration + seed.sql from scratch
```

---

## Part 2 — Hosted Supabase (staging / production)

### 1. Create a project

At https://supabase.com/dashboard → **New project**. Choose a region and a strong
database password. When it finishes provisioning, open **Project Settings → API**
and note:

- **Project URL** → your `VITE_SUPABASE_URL`
- **`anon` `public` key** → your `VITE_SUPABASE_ANON_KEY`
- The **project ref** (the `xxxx` in `https://xxxx.supabase.co`)

> Only ever ship the **anon** key to the browser. Never expose the `service_role` key.

### 2. Link the CLI to the project

```bash
pnpm exec supabase login                      # opens a browser to authorize
pnpm exec supabase link --project-ref <ref>   # link this repo to the project
```

### 3. Push the schema

```bash
pnpm exec supabase db push
```

This applies everything in `supabase/migrations/` (tables, RLS, the grading RPCs,
triggers) to the hosted database. Run it again after adding new migrations.

### 4. Configure Auth

**Dashboard → Authentication → URL Configuration**

- **Site URL**: your quiz app URL (e.g. `https://quiz.ascent.app`)
- **Redirect URLs** (allow-list) — add each app + its OAuth callback path:
  - `https://ascent.app/**`
  - `https://quiz.ascent.app/**`
  - `https://srs.ascent.app/**`

**Dashboard → Authentication → Providers → Google** — enable it and paste your
Google OAuth **Client ID** and **Client Secret**.

> To create the Google credentials: Google Cloud Console → **APIs & Services →
> Credentials → OAuth client ID** (type *Web application*).
> - **Authorized JavaScript origins**: your app origins (e.g. `https://quiz.ascent.app`)
> - **Authorized redirect URIs**: the Supabase callback —
>   `https://<ref>.supabase.co/auth/v1/callback`

Email confirmations are usually **on** for hosted projects; the app already
handles the "check your email" state on sign-up.

*(Optional)* If you'd rather manage auth config as code, `supabase config push`
syncs `supabase/config.toml` to the linked project instead of the dashboard.

### 5. Wire the app env

Set these wherever the apps are built/hosted (locally in `apps/quiz/.env`, or as
build env vars in your host — see the Vercel guide):

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the project's `anon` key |

### 6. (Optional) Seed content

Quizzes are user-owned, so create them by signing in and using **Import JSON** or
**Load sample quiz**. There's no server-side seed step for a hosted project.

---

## Environment variable reference

| Variable | Used by | Where it goes | Notes |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | quiz, shell (browser) | per-app `.env` / host env | Public |
| `VITE_SUPABASE_ANON_KEY` | quiz, shell (browser) | per-app `.env` / host env | Public, RLS-guarded |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | local `supabase start` | gitignored root `.env` | Local only; use the dashboard for hosted |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | local `supabase start` | gitignored root `.env` | Local only |

## Verify

- [ ] `pnpm exec supabase status` (local) or the dashboard shows the project healthy
- [ ] `pnpm db:push` applied all migrations with no errors (hosted)
- [ ] Sign up + sign in with email/password works
- [ ] "Continue with Google" completes and lands back on the dashboard
- [ ] A second account sees a public quiz in **Public quizzes** and can take it,
      but cannot read another user's private quiz (RLS)

## Troubleshooting

- **`supabase start` fails**: make sure Docker Desktop is running.
- **App shows "Supabase client not initialized"**: the `VITE_SUPABASE_*` env vars
  aren't set for that app — check its `.env` (local) or host env vars.
- **Types out of date after a migration**: re-run `pnpm db:types` (local) or
  `pnpm exec supabase gen types typescript --linked > packages/supabase/src/database.types.ts` (hosted).
- **Google sign-in errors**: confirm the Supabase callback URL is in Google's
  *Authorized redirect URIs* and your app origin is in Supabase's *Redirect URLs*.
