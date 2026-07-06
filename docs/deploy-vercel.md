# Deploying to Vercel

Ascent is three static SPAs from one pnpm monorepo, each mapped to its own
subdomain. On Vercel that means **three projects from the same repository**, each
with a different **Root Directory**:

| App | Root Directory | Domain | Needs Supabase env |
| --- | --- | --- | --- |
| Shell (hub) | `apps/shell` | `ascent.app` | yes |
| Quiz simulator | `apps/quiz` | `quiz.ascent.app` | yes |
| Spaced repetition | `apps/srs` | `srs.ascent.app` | no |

The backend is **Supabase** (see `docs/supabase-setup.md`) — Vercel only serves the
static front-ends. Because `packages/supabase/src/database.types.ts` is committed,
builds don't need a live database.

## Prerequisites

- A **hosted Supabase project** (Part 2 of the Supabase guide) with its URL + anon key
- The repo pushed to **GitHub/GitLab/Bitbucket**
- A **Vercel account** with access to that repo
- DNS control for `ascent.app` (to point subdomains at Vercel)

---

## 1. Push the repo

```bash
git remote add origin git@github.com:<you>/ascent.git
git push -u origin main
```

## 2. Add the SPA rewrite for each app

Client-side routes (e.g. `/quizzes/:id/take`) must fall back to `index.html`.
Create a `vercel.json` **in each app** (`apps/shell`, `apps/quiz`, `apps/srs`):

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Commit these before importing.

## 3. Create the Quiz project

In Vercel → **Add New → Project** → import the repo, then:

- **Root Directory**: `apps/quiz` (Vercel detects the pnpm workspace and installs
  from the repo root automatically)
- **Framework Preset**: `Vite`
- **Build Command**: leave default (`pnpm run build`) — runs `tsc && vite build`
- **Output Directory**: leave default (`dist`)
- **Install Command**: leave default (Vercel reads `pnpm@…` from the root
  `package.json` and installs the whole workspace)

Under **Environment Variables**, add for **Production** (and **Preview**):

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | your project's `anon` key |

Click **Deploy**. You should get a working `*.vercel.app` URL.

## 4. Create the Shell and SRS projects

Repeat **Add New → Project** on the **same repo** twice more:

- **Shell** — Root Directory `apps/shell`, same two `VITE_SUPABASE_*` env vars.
- **SRS** — Root Directory `apps/srs`, **no** env vars (it has no backend).

Vercel keeps three independent projects wired to the same Git repo; a push
redeploys whichever apps changed.

## 5. Attach custom domains

For each project → **Settings → Domains → Add**:

- Shell → `ascent.app` (and `www.ascent.app` → redirect to apex, optional)
- Quiz → `quiz.ascent.app`
- SRS → `srs.ascent.app`

Vercel shows the DNS records to add at your registrar:

- Apex `ascent.app` → an **A record** to Vercel's IP (Vercel displays it), or an
  `ALIAS`/`ANAME` if your DNS supports it.
- Subdomains → a **CNAME** to `cname.vercel-dns.com`.

Wait for DNS to verify (Vercel issues TLS automatically).

## 6. Tell Supabase about the production URLs

In the Supabase dashboard → **Authentication → URL Configuration**:

- **Site URL**: `https://quiz.ascent.app`
- **Redirect URLs**: add `https://ascent.app/**`, `https://quiz.ascent.app/**`,
  `https://srs.ascent.app/**`

And in **Google Cloud Console** (if using Google sign-in), add the production app
origins to **Authorized JavaScript origins** and keep the Supabase callback
(`https://<ref>.supabase.co/auth/v1/callback`) in **Authorized redirect URIs**.

> Cross-subdomain sessions work in production automatically: the app scopes the
> auth cookie to `.ascent.app`, so signing in on `quiz.ascent.app` carries to the
> shell and SRS.

## 7. Verify the deployment

- [ ] Each subdomain loads over HTTPS
- [ ] A deep link (e.g. `https://quiz.ascent.app/import`) loads directly (SPA rewrite)
- [ ] Email/password and Google sign-in both work on the live site
- [ ] Signing in on `quiz.ascent.app` shows you signed in on `ascent.app`
- [ ] Taking a public quiz grades and shows the review (server-side RPCs reachable)

---

## Notes & gotchas

- **pnpm version**: Vercel uses the `packageManager` field in the root
  `package.json` (`pnpm@9.10.0`) via corepack — no extra config needed.
- **Workspace packages**: apps consume `@ascent/ui|core|supabase` as TypeScript
  source; Vercel's workspace install links them, and Vite bundles them at build.
- **DB migrations are separate**: Vercel never touches Postgres. Apply schema
  changes with `pnpm exec supabase db push` against the linked project (ideally as
  part of your release process), *before* the front-end that depends on them ships.
- **Env var changes require a redeploy**: `VITE_*` values are inlined at build
  time, so update them in Vercel and trigger a new deployment to take effect.
- **Alternative hosts**: the same `dist/` output deploys to Cloudflare Pages or
  Netlify — set the build command to `pnpm --filter @ascent/quiz build`, output
  `apps/quiz/dist`, and add an equivalent SPA fallback/redirect.
