# SEO test results: 4 December 2026

**Where these were run:** in a local workspace copy of the site. Nothing was deployed, and nothing below was measured on the live site unless it is marked as live.

## Commands

| Command | Result |
|---|---|
| `npm run build` | 50 pages + 404.html + sitemap.xml prerendered. (There were 49 before; the USA guide was restored.) |
| `npm run test:release` | **18 of 18 passed** |
| `npx vitest run` (unit) | **63 of 64 passed.** The one failure existed before this work: "no calculator code or links remain in src/". `npm run cleanup` would delete the retired calculator files, which needs your approval. |
| `npx wrangler dev -c wrangler.localtest.json --local` | Started. This config is a copy without the remote D1 binding and routes, so the remote database is never touched. |
| `npx wrangler deploy --dry-run` | OK. 181 asset files, 817.68 KiB total (134.74 KiB gzip). Bindings unchanged. |

## HTTP checks (local wrangler dev, 4 Dec)

| Request | Result |
|---|---|
| `/data-buying-companies-usa` | 200 |
| `/data-buying-companies-canada` | 301 → `/data-buying-companies` |
| `/404` | 404 (previously a soft 200) |
| `/about/index.html`, `/index.html`, `/x.html` | single 301 to the clean URL (unit tests) |

## Client-side navigation (Playwright, Chromium, local worker)

| Route | Title | og:type | Canonical | JSON-LD |
|---|---|---|---|---|
| `/` | Muffin Data \| We Buy Business Data for AI Training | website | https://www.muffindata.online/ | WebPage, Organization, WebSite |
| → `/insights/how-to-sell-your-company-data` | How to Sell Your Company's Data: A Step-by-Step Guide \| Muffin Data | **article** | /insights/how-to-sell-your-company-data | WebPage, BreadcrumbList, **Article** |
| → `/data-buying-companies-usa` | Data Buying Companies in the USA: A Seller's Guide \| Muffin Data | website | /data-buying-companies-usa | WebPage, BreadcrumbList, **FAQPage** |

There were no console errors.

Before this change, navigating in the client kept the home page's JSON-LD and og:type on every page.

## Lighthouse 12.8 lab results (local worker, simulated throttling)

| Page | Device | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| Home | mobile | 93 | 100 | 100 | 100 | 2.8 s | 0 | 40 ms |
| Home | desktop | 99 | 100 | 100 | 100 | 0.8 s | 0 | 0 ms |
| USA guide | mobile | 90 | 100 | 100 | 100 | 3.3 s | 0 | 0 ms |
| USA guide | desktop | 100 | 100 | 100 | 100 | 0.7 s | 0 | 0 ms |
| How-to-sell | mobile | 93 | 100 | 100 | 100 | 2.9 s | 0 | 10 ms |
| How-to-sell | desktop | 100 | 100 | 100 | 100 | 0.7 s | 0 | 0 ms |

These are **lab** numbers from a local dev server, not a CDN, and are not field data. On mobile, the LCP element is the hero H1.

Lighthouse attributes about 300 ms to render-blocking CSS (16 KB) and `js-flag.js` (1 KB). The script is kept because the CSP forbids inline scripts.

Field data (CrUX / Search Console Core Web Vitals) was **not available** and needs checking after deploy.

A possible next step, not implemented: inline the critical hero CSS.

## Structured data

- A release test asserts that every page's static JSON-LD and og:type **equal** what `shared/structured-data.js` produces. The client uses the same function.
- After the refactor, the JSON-LD of all 51 HTML files was diffed against the previous build. They are identical apart from the one intended India FAQ text edit.

## Content overlap

Measured on visible text, using 5-word shingles:

| Comparison | Result |
|---|---|
| USA page vs hub | 15.2% of the USA page's shingles (Jaccard 5.0%) |
| USA page vs India page | 11.3% |

## Not tested

- **Live site after deploy:** there has been no deploy.
- **Live checks from this workspace:** the egress proxy blocks outbound requests to muffindata.online. The live baseline was captured earlier through the browser.
- **Email delivery and remote D1 writes:** not tested, as required.
