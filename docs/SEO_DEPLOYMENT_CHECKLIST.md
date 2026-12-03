# SEO deployment checklist: 4 December 2026

Nothing in this checklist has been run. Each step needs your go-ahead.

## Before deploy

1. Copy the changed files into the project folder.
   - A backup of the previous versions is in `docs/seo-backup-2026-12-04/`.
2. `npm install`, only if `package.json` changed. It did change: three new scripts, but no new dependencies.
3. `npm run verify:release`. This builds the site and runs the 18 release checks, and every check must pass.
4. `npx vitest run`. The only expected failure is the calculator cleanup test.
   - That failure can be cleared with `npm run cleanup`, which deletes the retired calculator files.
   - Deleting those files needs your approval.
5. `npx wrangler deploy --dry-run`. Confirm the bindings are unchanged.
   - `wrangler.localtest.json` is a local-only copy and must **not** be deployed or committed.

## Deploy (approval required)

6. `npm run deploy`. This runs the build, the release tests and `wrangler deploy`.

## Live checks after deploy

Run these with curl or a browser.

| Check | Expected |
|---|---|
| `https://www.muffindata.online/data-buying-companies-usa` | 200, self-canonical |
| `/data-buying-companies-canada`, `-north-america`, `-worldwide` | single 301 to `/data-buying-companies` |
| `/404` | 404 |
| `/about/index.html` | single 301 (not 307) to `/about` |
| `http://muffindata.online/?utm_source=x` | single 301 to `https://www.muffindata.online/?utm_source=x` |
| `/sitemap.xml` | 50 URLs including `/data-buying-companies-usa`; lastmod 2026-12-04 on the changed pages |
| View source of `/` | Title "Muffin Data \| We Buy Business Data for AI Training" |

The 50 is derived from the page inventory, not hard-coded.

Also test a form. Use a test submission only with your approval, because production email is sent.

## Search Console (manual)

7. Resubmit `sitemap.xml`.
8. URL Inspection, then Request Indexing, once each for:
   - `/data-buying-companies-usa`
   - `/`
   - `/insights/how-to-sell-your-company-data`
   - `/insights/selling-data-when-closing-a-business`
   - `/data-buying-companies`

Do **not** use the Indexing API; it is only for job postings and livestreams.

IndexNow: optional, and only with your approval.

9. Fill in `SEO_INDEXING_ISSUES.csv`:
   - export the 11 "Google chose different canonical" URLs and the 2 "Crawled – currently not indexed" URLs
   - inspect each URL
   - record which canonical Google selected

## Cloudflare dashboard (manual, read-only check)

Change nothing without approval.

- **DNS:** the apex and www records are proxied (orange cloud), and the Worker route covers both hosts.
- **SSL/TLS:** "Always Use HTTPS" is on or off as you prefer. The Worker already redirects HTTP in one hop, so a second redirect at the edge would add a hop. Check `http://` gives a **single** 301.
- **Redirect Rules / Page Rules / Bulk Redirects:** none should duplicate the Worker's redirects. Duplicates cause chains.
- **Caching:** no "Cache Everything" rule on `/api/*`.
- **Workers:** only one Worker is routed to `muffindata.online/*` and `www.muffindata.online/*`.

## Recommendations needing approval

- **Unused D1 binding:** remove `muffin_data_db` (remote: true) from `wrangler.jsonc`. It has no reference in the code. This is a recommendation only.
- **GA4:** confirm `VITE_GA_MEASUREMENT_ID` is set at build time if analytics is wanted. Without it, analytics is off entirely.
- **Retired calculator files:** `npm run cleanup` deletes them.
