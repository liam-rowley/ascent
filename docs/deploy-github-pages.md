# Deploying to GitHub Pages

GitHub Pages serves **one static site per repository**, so unlike the
subdomain-per-app setup (see `docs/deploy-vercel.md`), all three apps are built
with path bases and merged into a single tree:

| App | Path | Example URL |
| --- | --- | --- |
| Shell (hub) | `/` | `https://<user>.github.io/ascent/` |
| Quiz simulator | `/quiz/` | `https://<user>.github.io/ascent/quiz/` |
| Spaced repetition | `/srs/` | `https://<user>.github.io/ascent/srs/` |

The workflow that does this is `.github/workflows/deploy-pages.yml`: it builds
each app with the right `BASE_PATH`, rewrites the cross-app links via
`VITE_QUIZ_URL` / `VITE_SRS_URL` / `VITE_HUB_URL`, assembles the merged `site/`
tree, and publishes it with `actions/deploy-pages`. It runs on every push to
`main` (and manually via **Run workflow**).

## One-time setup

1. **Enable Pages**: repo **Settings → Pages → Build and deployment →
   Source: GitHub Actions**.
2. **Supabase env** (optional but needed for sign-in and quiz data): repo
   **Settings → Secrets and variables → Actions**, add — as either variables
   or secrets:
   - `VITE_SUPABASE_URL` — `https://<ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` — the project's `anon` key (publishable; it is
     inlined into the JS bundle on any host)

   Without them the site still deploys and renders, but auth and quiz data are
   disabled (the workflow emits a warning).
3. **Supabase URL allow-list** (if using auth): Supabase dashboard →
   **Authentication → URL Configuration** → add
   `https://<user>.github.io/<repo>/**` to **Redirect URLs**. For Google
   sign-in, also add `https://<user>.github.io` to **Authorized JavaScript
   origins** in the Google Cloud Console (the Supabase callback URL stays the
   same).

Push to `main` (or run the workflow manually) and the site appears at
`https://<user>.github.io/<repo>/`.

## How the Pages quirks are handled

- **Base paths**: each Vite config reads `BASE_PATH` (defaults to `/`), so
  assets resolve under `/<repo>/…`. The quiz app's React Router gets a matching
  `basename` from `import.meta.env.BASE_URL`, and the Google OAuth callback is
  built from it too.
- **SPA deep links**: Pages has no rewrite rules; it serves the root `404.html`
  for unknown paths. The workflow copies the built quiz `index.html` to
  `404.html`, so refreshing or deep-linking a quiz route (e.g.
  `/<repo>/quiz/import`) loads the app directly — no redirect hack. (Bad URLs
  outside `/quiz/` land on the quiz router's not-found page.)
- **Auth sessions**: everything is one origin on Pages, so the session cookie
  is host-only (`*.github.io` is on the Public Suffix List; a parent-domain
  cookie isn't possible or needed) and is naturally shared by all three apps.
- **Repo name / custom domain**: the workflow derives the base path from the
  repository name (`/<repo>/`), and uses `/` for `<user>.github.io` repos. If
  you attach a custom domain (served from `/`), set a repo **Actions variable**
  `PAGES_BASE_PATH` to `/` — and add the domain to the Supabase redirect
  allow-list.

## Testing the Pages build locally

```bash
BASE_PATH=/ascent/ VITE_QUIZ_URL=/ascent/quiz/ VITE_SRS_URL=/ascent/srs/ \
  pnpm --filter @ascent/shell build
BASE_PATH=/ascent/quiz/ VITE_HUB_URL=/ascent/ pnpm --filter @ascent/quiz build
BASE_PATH=/ascent/srs/  VITE_HUB_URL=/ascent/ pnpm --filter @ascent/srs build

mkdir -p /tmp/site/ascent/quiz /tmp/site/ascent/srs
cp -r apps/shell/dist/. /tmp/site/ascent/
cp -r apps/quiz/dist/.  /tmp/site/ascent/quiz/
cp -r apps/srs/dist/.   /tmp/site/ascent/srs/
cp apps/quiz/dist/index.html /tmp/site/404.html

npx serve /tmp/site   # then open http://localhost:3000/ascent/
```

## Notes & gotchas

- **`VITE_*` values are inlined at build time** — changing a secret/variable
  takes effect on the next deploy, not retroactively.
- **404 status on deep links** is inherent to the Pages fallback trick: the
  page renders fine, but the HTTP status is 404 (matters only for SEO).
- **Database migrations are separate**: Pages never touches Postgres; apply
  schema changes with `pnpm exec supabase db push` (see
  `docs/supabase-setup.md`).
- **Subdomain deploys are unaffected**: without `BASE_PATH` everything builds
  exactly as before, so Vercel/Cloudflare/Netlify setups keep working.
