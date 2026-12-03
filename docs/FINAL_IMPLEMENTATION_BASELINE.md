# Final implementation baseline (25 Nov 2026, before this round's changes)

This baseline was recorded before any edit in this round. Backups of every file changed in this round are in `docs/seo-backup-2026-11-25-round3/`. Earlier reports and backups are untouched.

The project has no Git repository, so file backups are used instead of a branch.

## Files inspected

- **Project config:** `package.json`, `vite.config.js`, `wrangler.jsonc`, `index.html`, `public/_headers`, `public/robots.txt`, `.env.example`, `.dev.vars.example`
- **Routing and layout:** `src/routes.js`, `src/App.jsx`, `src/main.jsx`, `src/components/layout/{Layout,Header,Footer}.jsx`
- **SEO:** `src/hooks/useSeo.js`, `src/content/pages.js`, `scripts/prerender.mjs` (sitemap and JSON-LD)
- **Forms and API:**
  - `src/components/forms/*`, `src/pages/Contact.jsx`
  - `src/hooks/useSubmission.js`, `src/lib/api.js`
  - `shared/schemas.js`, `shared/options.js`
  - `worker/index.js`, `worker/email.js`
- **Database:** `migrations/0001`–`0004`
- **Legal pages:** `src/pages/legal/{Privacy,CookiePolicy,Terms,DataSubmissionTerms}.jsx`
- **Earlier reports:** `docs/SEO_*`, `docs/GOOGLE_SEARCH_CONSOLE_SETUP.md`, `docs/DELIVERY_REPORT.md`
- **Agreement drafts:** `docs/legal-drafts/*` (10 drafts + README)

## Analytics, tracking and third-party scripts (before)

- **None.** No Google tag, Tag Manager, Meta pixel, ads or other third-party script.
- `index.html` loads only `/js-flag.js` (same-origin) and the app bundle.
- **No cookie banner.** The published Cookie Policy states that no analytics or advertising cookies are used.
- **CSP** (`public/_headers`): `script-src 'self'; connect-src 'self'`, which would block any third-party tag.

## Environments

| | Local / development | Production |
|---|---|---|
| Front end | `npm run dev` (Vite, port 5173) | Prerendered `dist/`, served by the Cloudflare Worker `muffin-data` |
| API | `npx wrangler dev` (port 8787) | Worker `/api/submissions/:kind` |
| Database | D1 `muffin-data-db`, local (`--local`) | D1 `muffin-data-db`, id `bb4e8244-…`, binding `DB` (the binding `muffin_data_db` with `remote: true` points to the same production DB) |
| Domains | localhost | muffindata.online, www → apex 301 |

Production migrations are applied only by `npm run db:migrate:remote`. It was **not run**.

## Forms and database (summary — details in `FORM_AND_DATABASE_AUDIT.md`)

**Five forms → one table, `submissions`:**

| Form | Page | `kind` | Shape |
|---|---|---|---|
| Sell your data | /sell-your-data | `sell` | 3 steps, about 30 fields |
| Data evaluation | /get-a-data-evaluation | `evaluation` | |
| Data partner | /data-partners | `partner` | |
| AI developer (buyer) | /ai-developers | `ai-developer` | |
| Contact | /contact | `contact` | |

- **Columns:** id, kind, created_at, full_name, email, company, country, industry, status, plus the full validated payload as JSON, the hashed IP and the user agent.
- **Legacy tables** (`enquiries`, `referrals`, `contact_messages`, `quotes`) remain for historical records and are no longer written to.

## Baseline results

| Check | Result |
|---|---|
| `npm test` | 34 passed, 1 failed (`no calculator code or links remain in src/`: the calculator files are still on disk because `npm run cleanup` hasn't been run) |
| `npm run build` | Succeeded; 53 pages + 404 + sitemap |
| Lint / type check | Not configured (no ESLint or TypeScript in the project) |
| Homepage order | Correct: "…Sell it to us and get money for your old stack." directly above "AI has learned from the public web…" |
| Calculator | No live UI, route or link; 29 retired files are awaiting `npm run cleanup` |
