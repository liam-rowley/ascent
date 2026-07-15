# Ascent

A monorepo of focused learning apps. Each sub-app lives on its own subdomain
under a shared design system and (where needed) a shared Supabase backend.

| App           | Subdomain          | Status | Description                                   |
| ------------- | ------------------ | ------ | --------------------------------------------- |
| `apps/shell`  | `ascent.app`       | live   | Landing/hub linking to the sub-apps           |
| `apps/quiz`   | `quiz.ascent.app`  | live   | Exam/certification quiz simulator             |
| `apps/srs`    | `srs.ascent.app`   | soon   | Spaced-repetition app (placeholder)           |

## Structure

```
apps/
  shell/     landing/hub (ascent.app)
  quiz/      quiz simulator (quiz.ascent.app)
  srs/       "coming soon" placeholder (srs.ascent.app)
packages/
  config/    shared tsconfig bases (extended by each app/package)
  ui/        shared React components + Tailwind v4 theme tokens
  core/      canonical quiz schema (Zod), import/export, grading — unit tested
  supabase/  typed Supabase browser client, auth provider/hooks, generated DB types
supabase/    Supabase CLI project (config, migrations, seed)
```

## Tech stack

- **Build**: pnpm workspaces, Vite 8, React 19 (React Compiler), TypeScript 6, oxlint
- **UI**: Tailwind CSS v4 (shared `@theme` tokens), React Router, TanStack Query
- **Backend**: Supabase (Postgres + Auth + RLS); email/password + Google sign-in
- **Testing**: vitest (`packages/core`)

## Prerequisites

- Node ≥ 20, pnpm 9
- Docker (for local Supabase)
- Supabase CLI (installed as a dev dependency; run via `pnpm exec supabase …`)

## Local development

```bash
pnpm install

# 1. Start the local Supabase stack (Postgres + Auth + Studio, via Docker)
pnpm db:start                 # supabase start
pnpm db:types                 # regenerate packages/supabase/src/database.types.ts

# 2. Point the quiz app at local Supabase
#    Copy the URL + anon key from `pnpm exec supabase status` into apps/quiz/.env:
#      VITE_SUPABASE_URL=http://127.0.0.1:54321
#      VITE_SUPABASE_ANON_KEY=<anon key>

# 3. Run apps (separate terminals) — each on its own port
pnpm dev:shell                # http://localhost:5173
pnpm dev:quiz                 # http://localhost:5174
pnpm dev:srs                  # http://localhost:5175
```

Reset the database (re-applies migrations + seed): `pnpm db:reset`.

### Google sign-in

Email/password works out of the box (email confirmation is disabled locally).
Google OAuth needs a real OAuth client — the one manual step:

1. In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   create an **OAuth 2.0 Client ID** (type: Web application) with:
   - **Authorized JavaScript origins**: your app origins, e.g.
     `http://localhost:5174` (local) and `https://quiz.ascent.app` (prod).
   - **Authorized redirect URIs**: the **Supabase** auth callback, not the app —
     `http://127.0.0.1:54321/auth/v1/callback` (local) and
     `https://<project-ref>.supabase.co/auth/v1/callback` (prod).
2. Put the client ID/secret in the gitignored **root `.env`** (the Supabase CLI
   loads it automatically on `pnpm db:start`):
   ```bash
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=<your-client-id>
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=<your-secret>
   ```
3. `pnpm db:stop && pnpm db:start` to reload the config.

The provider is already enabled in `supabase/config.toml`; the app redirects to
`/<origin>/auth/callback` after sign-in. For production, set the same two
secrets in the Supabase dashboard (Authentication → Providers → Google).

## Quiz JSON format

Quizzes are user-owned and portable. The canonical, versioned format is defined
in `packages/core` (`quizSchemaV1`, with a JSON Schema available via
`quizJsonSchema()`). Any file matching it can be imported from the quiz app's
**Import** screen. Minimal example:

```json
{
  "schemaVersion": "1",
  "title": "Sample Exam",
  "settings": { "timeLimitSeconds": 300, "passThreshold": 70 },
  "questions": [
    {
      "id": "q1",
      "type": "single",
      "prompt": "Which element represents the main content of a page?",
      "explanation": "<main> is the dominant content of the document body.",
      "options": [
        { "id": "a", "text": "<div>", "correct": false },
        { "id": "b", "text": "<main>", "correct": true }
      ]
    }
  ]
}
```

Question `type` is `single`, `multi`, or `trueFalse`. Grading is all-or-nothing
per question and points-weighted; see `gradeAttempt` in `packages/core`.

## Scripts

| Script            | What it does                                    |
| ----------------- | ----------------------------------------------- |
| `pnpm build`      | Build all apps                                  |
| `pnpm lint`       | oxlint across the workspace                     |
| `pnpm typecheck`  | `tsc --noEmit` in every package/app             |
| `pnpm test`       | vitest (`packages/core`)                        |
| `pnpm db:start` / `db:stop` / `db:reset` / `db:types` | local Supabase helpers |

## Deployment (host-agnostic)

Each app is a static SPA (`pnpm --filter @ascent/<app> build` → `dist/`),
deployable to Cloudflare Pages, Vercel, or Netlify — see `docs/deploy-vercel.md`.
**GitHub Pages** is also supported out of the box: `.github/workflows/deploy-pages.yml`
publishes all three apps as one site (shell at `/`, quiz at `/quiz/`, srs at
`/srs/`) on every push to `main` — see `docs/deploy-github-pages.md`.
Recommended subdomain setup:

1. Create a hosted Supabase project; apply `supabase/migrations` (`supabase db push`).
2. Configure Auth: add each subdomain to the redirect allow-list; enable Google.
3. Deploy one static project per app, each mapped to its subdomain:
   - `apps/shell` → `ascent.app`
   - `apps/quiz` → `quiz.ascent.app`
   - `apps/srs` → `srs.ascent.app`
4. Set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` for the quiz app build.

**Cross-subdomain sessions**: the Supabase client stores its session in a cookie
scoped to `.ascent.app` (see `packages/supabase`), so signing in on one subdomain
carries to the others. Locally, use `*.ascent.localhost` hostnames to exercise this.

**Server-side grading (anti-cheat)**: quiz rows are owner-only under RLS. Non-owners
reach public quizzes only through `SECURITY DEFINER` RPCs that never expose the
answer key before submission — `list_public_quizzes()` (metadata), `get_exam_quiz()`
(content with `correct`/`explanation` stripped), and `submit_attempt()` (grades
server-side and stores a review snapshot). Grading never happens on the client.
