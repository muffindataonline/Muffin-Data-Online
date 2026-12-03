# Final test results (25 Nov 2026)

These tests were run in a copy of the project with the same source. Your computer was disconnected, so they weren't run on it.

## Unit tests (`npm test`)

| Suite | Tests | Before cleanup | After cleanup (rehearsed) |
|---|---|---|---|
| Form schemas | 7 | Pass | Pass |
| Content integrity / SEO metadata / routes | 6 | Pass | Pass |
| SEO guide pages + homepage order | 3 | Pass | Pass |
| Buyer directories | 4 | Pass | Pass |
| Redirects and calculator removal | 6 | 5 pass, **1 fail** ("no calculator code in src/": dead files still on disk) | Pass |
| GA4 analytics and consent | 9 | Pass | Pass |
| `calculator.test.js` (dead code) | 9 | Pass | Deleted with the dead code |
| **Total** | | **43 pass / 1 fail** | **35 / 35 pass** |

## Build

`npm run build` succeeded: 53 pages + 404 + sitemap.

## Lint and type check

Not configured in the project (no ESLint, no TypeScript), so not run. The production build compiles every module.

## Browser tests (headless Chrome)

- **Consent:** 11/11 scenarios pass (see `GA4_FINAL_VERIFICATION.md`).
- **Buyer form:** start event sent, no form text in analytics, client validation works.
- **Homepage order:** correct at 1366, 768 and 390 px.

## SEO validation of the build

- 53 pages, sitemap = 53, no duplicate titles or descriptions.
- 53/53 canonicals, 53/53 single H1, no noindex.
- No broken links, no orphans.
- All JSON-LD valid.
- 0 matches for "calculat" or "₹".

## Not tested (needs deploy or access)

- Live email delivery.
- Live D1 writes.
- Real GA4 hits.
- Live redirects and HTTP status codes.
- PageSpeed on Cloudflare.
