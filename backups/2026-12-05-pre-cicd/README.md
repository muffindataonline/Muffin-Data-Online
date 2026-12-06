# Muffin Data — muffindata.online

**We buy business data. From every industry. Across the globe.**

Production website for Muffin Data, a global business data acquisition company that buys eligible data assets directly from companies across industries.

- **Front end:** React 18 · JavaScript (JSX) · Vite · Tailwind CSS v4 · React Router · React Hook Form + Zod · Framer Motion · Lucide icons · Inter, Inter Tight & JetBrains Mono (self-hosted)
- **Back end:** Cloudflare Worker (REST API) · Cloudflare **D1** (SQLite) · **Resend** transactional email
- **Hosting:** Cloudflare Workers + Static Assets on `muffindata.online`
- **Contact:** hello@muffindata.online

See `docs/DELIVERY_REPORT.md` for the November 2026 relaunch report and `docs/legal-drafts/` for the commercial document drafts (for legal review).

---

## 1. Project structure

```
├─ index.html                 Base HTML (<!--SEO:START/END--> is replaced per route at build)
├─ public/                    Logos, favicons, OG image, robots.txt, _headers (security headers)
├─ shared/                    Used by BOTH the browser and the Worker
│  ├─ schemas.js              Zod schemas for all 5 forms + FORMS registry
│  ├─ options.js              Industry, data category, format… option lists
│  ├─ countries.js            Country + region lists (form selectors)
│  └─ redirects.js            301 map for retired URLs (incl. /calculator)
├─ src/
│  ├─ config/site.js          Brand, email, CTAs, header NAV, FOOTER_NAV
│  ├─ content/                ALL site copy that is data-driven:
│  │  ├─ industries.js        17 industry pages + 24 additional sectors
│  │  ├─ acquisition.js       7 stages, value factors, exclusivity terms, eligibility
│  │  ├─ insights.js          Insights articles
│  │  ├─ faqs.json            30 FAQs (also FAQPage schema)
│  │  └─ pages.js             Per-route title/description/breadcrumb/schema/sitemap priority
│  ├─ components/             layout/, ui/, forms/, sections/, illustrations/
│  ├─ pages/                  One file per page (+ IndustryDetail and Article templates)
│  ├─ routes.js               Route list (lazy in browser, eager at build)
│  └─ styles/index.css        Design tokens (brand colours, fonts, shadows)
├─ worker/                    index.js (router, redirects, API), email.js (Resend + templates)
├─ migrations/                D1 schema — 0004_submissions.sql is the current forms table
├─ scripts/prerender.mjs      SSG: full HTML per route, meta, JSON-LD, 404.html, sitemap.xml
├─ tests/site.test.js         Schemas, content integrity, routes↔SEO, redirects, calculator removal
└─ docs/                      Delivery report + legal drafts
```

### Editing content
- **Industry pages:** edit `src/content/industries.js`. Adding an entry creates the page, route, metadata, sitemap entry and menu link automatically. Keep `name` in sync with `INDUSTRY_OPTIONS` in `shared/options.js` (a test checks this).
- **Insights:** add an object to `src/content/insights.js`.
- **FAQs:** `src/content/faqs.json`. Keep answers consistent with the Data Acquisition Policy and Data Submission Terms.
- **SEO titles/descriptions:** `src/content/pages.js`.

## 2. Forms & API

| Form | Page | Endpoint | ID prefix |
|---|---|---|---|
| A — Sell Your Data (3 steps, 30 fields) | `/sell-your-data` | `POST /api/submissions/sell` | `MDS-` |
| B — Get a Data Evaluation | `/get-a-data-evaluation` | `POST /api/submissions/evaluation` | `MDE-` |
| C — Data Partner Application | `/data-partners` | `POST /api/submissions/partner` | `MDP-` |
| D — AI Developer Enquiry | `/ai-developers` | `POST /api/submissions/ai-developer` | `MDA-` |
| Contact | `/contact` | `POST /api/submissions/contact` | `MDC-` |

Every submission is validated with the same Zod schema on the client and the server, stored in D1 table `submissions` (full JSON in `payload`, plus a `status` column for your pipeline), emailed to `MAIL_TO`, and acknowledged to the sender. Security: same-origin check, JSON-only, 48 KB body limit, honeypot, 6 submissions/hour per hashed IP, parameterised SQL, HTML-escaped emails. Forms accept **descriptions only** — no file uploads (see delivery report for adding R2 uploads later).

Retired endpoints (`/api/quotes`, `/api/referrals`, `/api/contact`, `/api/calculator`) return **410 Gone**.

## 3. Local development

```bash
npm install
npm run cleanup        # one-off after the Nov 2026 relaunch: deletes retired calculator/licensing files
npm run dev            # Vite on :5173 (proxies /api to :8787)
npm run dev:worker     # wrangler dev on :8787 (API + built site)
npm test               # vitest
npm run build          # build + prerender 43 pages + sitemap
```
Copy `.dev.vars.example` → `.dev.vars`. Apply migrations locally: `npm run db:migrate:local`.

## 4. Deploy (Cloudflare)

```bash
npm run db:migrate:remote     # creates the new `submissions` table (0004)
npx wrangler secret put RESEND_API_KEY   # if not already set
npx wrangler secret put IP_SALT          # if not already set
npm run deploy
```
After deploying: submit `https://muffindata.online/sitemap.xml` in Google Search Console (see delivery report §10).

## 5. Tool logos (What data we buy)
The tools section shows a neutral monogram for each platform. To show official logos, download each vendor's logo from its official brand/press page (follow its brand guidelines), save it in `public/tools/` and map it in `TOOL_LOGOS` in `shared/tools.js`, e.g. `slack: "/tools/slack.svg"`.

## 6. Indexing after each deploy
- **Google:** Search Console → Sitemaps → submit `https://muffindata.online/sitemap.xml`; use URL Inspection → *Request indexing* for key pages.
- **Bing / Yandex / others:** `npm run indexnow` (uses the key file in `public/`).

## 7. Redirects
Old URLs are 301-redirected by the Worker using `shared/redirects.js`. Every key must also be listed in `wrangler.jsonc → assets.run_worker_first` (a test enforces this). `/calculator` → `/get-a-data-evaluation`.
