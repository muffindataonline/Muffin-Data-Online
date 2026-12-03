# SEO test results (25 Nov 2026)

These commands were run in a copy of the project with the same source files:

- `npm test` (vitest)
- `npm run build` (vite + SSR prerender)
- a build-output validator
- headless Chrome screenshots
- Lighthouse 12 on a local static server

The project has no lint or type-check script, so neither was run.

## Unit tests

| Test | Before | After (your folder, before cleanup) | After `npm run cleanup` |
|---|---|---|---|
| Form schemas (7 tests) | Pass | Pass | Pass |
| Content integrity (6 tests: industries, FAQs, unique titles/descriptions, routes ↔ SEO metadata) | Pass | Pass | Pass |
| SEO guide pages (3 tests) | Pass | Pass | Pass |
| Buyer directories (4 new tests) | — | Pass | Pass |
| No calculator page generated or in sitemap (new) | — | Pass | Pass |
| Live code never imports a retired file (new) | — | Pass | Pass |
| Redirects routed to the Worker / targets are live / `/calculator` → evaluation | Pass | Pass | Pass |
| **No calculator code or links remain in src/** | **Fail** | **Fail (expected)** | **Pass** |
| `tests/calculator.test.js` (9 tests of the retired calculator library) | Pass | Pass | Removed (test of deleted code) |
| **Total** | 28 pass / 1 fail | 34 pass / 1 fail | **26 pass / 0 fail** |

**Why "No calculator code" failed:** the calculator files are still on disk. They are not imported by any page, so the live site has no calculator. They can't be deleted from this session. Running `npm run cleanup` deletes them, and the deletion was rehearsed on a copy.

**Changes to the tests:**

- The calculator test was kept. It enforces the new rule that no calculator may exist.
- Two stricter calculator tests were added.
- Directory tests were added: every entry is sourced and labelled, regional minimums are met, there is no ranking or guarantee wording, and all guide links resolve.

## Build

`npm run build` succeeded: 53 pages prerendered, plus `404.html` and `sitemap.xml`. Before this round it was 47 pages.

## Build-output validation (all 53 pages)

| Check | Result |
|---|---|
| Duplicate titles or meta descriptions | None |
| Canonical present and self-referencing | 53/53 |
| Exactly one H1 | 53/53 |
| `noindex` on indexable pages | None |
| JSON-LD parses | All blocks valid JSON |
| Broken internal links | None |
| Orphan pages (no internal link in) | None |
| Sitemap = all indexable pages | 53/53; no calculator URL |
| "calculator" or "₹" in any built HTML | None |
| robots.txt | Allows all; blocks only `/api/`; points to the sitemap |

**Redirects:** `/calculator` → `/get-a-data-evaluation` (301) is checked by tests against `shared/redirects.js` and `wrangler.jsonc`. Live HTTP status codes need checking after deploy, because the Worker wasn't run here.

## Visual checks (headless Chrome)

- **Pages:** homepage at 1366 px; India directory at 1366 px; top-paying page at 390 px; earlier guide pages at both widths.
- **Result:** native styling, no overflow, and the payments table scrolls horizontally on mobile.
- **Homepage:** a thin divider now separates the two consecutive dark sections.
- **Logo:** shows as broken in these screenshots only, because the logo image files were not copied into the test copy.

## Lighthouse (/data-buying-companies-usa, local static server)

- Accessibility 100, SEO 100, Best practices 96, Performance 70.
- The performance score reflects the local test server, which has no compression and no cache headers (Lighthouse's main suggestions). Cloudflare applies compression in production.
- Re-measure with PageSpeed Insights after deploy.
- No design changes were made for performance.

## Forms

Form components, schemas, API routes and the database were not modified. The schema tests pass. Live submission can only be tested against the deployed Worker and D1.
