# SEO final audit, before changes (25 Nov 2026)

This audit was recorded before any change in this round. It does not replace `SEO_IMPLEMENTATION_REPORT.md` or the backups in `docs/seo-backup-2026-11-25/`, which are kept unchanged. Backups for this round are in `docs/seo-backup-2026-11-25-round2/`.

## Project

- **Stack:** React 18 + Vite 8 (plain JavaScript), Tailwind 4 and React Router 6.
- **Hosting:** prerendered to static HTML by `scripts/prerender.mjs` and served by a Cloudflare Worker (`worker/index.js`, `wrangler.jsonc`). Forms are stored in D1.
- **SEO system:**
  - Metadata comes from `src/content/pages.js`, with guide-page metadata in `src/content/guides.js`.
  - The prerenderer writes per-page title, description, canonical, OG/Twitter tags and JSON-LD: Organization, WebSite, WebPage, BreadcrumbList, Service, Article and FAQPage.
  - The sitemap is generated at build time. `robots.txt` allows everything except `/api/`.
- **Scripts available:** `build`, `test` (vitest), `cleanup`, `deploy`, `indexnow`. There is no lint or type-check script (no ESLint or TypeScript config in the project).

## Baseline results

- `npm test`: 28 passed, 1 failed (`no calculator code or links remain in src/`).
- `npm run build`: succeeded; 47 pages + 404 + sitemap.
- Homepage order: correct. "…Sell it to us and get money for your old stack." (`#revenue`) sits directly above "AI has learned from the public web…" (`#context-h`).

## Already completed (previous round)

- `/sell-data-to-ai-companies`, `/monetize-business-data`, `/us-data-protection` and `/data-buying-companies` exist, each with unique metadata, a canonical, a breadcrumb, visible FAQs and FAQPage schema.
- Homepage reorder, homepage title and description, About page brand disambiguation, footer Resources links, and contextual links from the sell, global and trust pages.

## Incomplete work from the brief

- Regional buyer directories (India, USA, Canada, North America, Worldwide) and `/top-paying-companies-for-data`.
- Competitor analysis, keyword research and mapping files, Search Console guide, test report.
- Calculator files still present on disk.

## Calculator inventory

**No live calculator.** No route, link, navigation item or footer item renders a calculator, and none appears in the built HTML or the sitemap.

- `/calculator` returns a 301 redirect to `/get-a-data-evaluation`.
- `/api/calculator` returns 410 Gone.

**Dead files still on disk.** None of these is imported by live code:

- `src/components/calculator/` (ValuationCalculator, NumberSlider, Segmented)
- `src/config/calculator.config.js`
- `src/lib/calculator.js`
- `src/lib/format.js` (₹ formatting, used only by the calculator)
- `src/pages/CalculatorPage.jsx`
- `src/pages/GetAQuote.jsx`, `src/pages/HowLicensingWorks.jsx`, `src/pages/ReferACompany.jsx`, `src/pages/legal/Disclaimer.jsx` (licensing-era pages that embed or link the calculator)
- `src/content/pages.json` (old metadata with "Business Data Valuation Calculator (₹)")
- `tests/calculator.test.js`
- `docs/CALCULATOR_METHODOLOGY.md`

All of these are already listed in `scripts/remove-retired-files.mjs` (`npm run cleanup`).

**Not a calculator:** `ToolsPicker` (What data we buy) shows counts of selected tools. It has no money, prices or valuation output, so it was kept.

## Existing defects

1. The failing test above. Its real cause is that the dead calculator files are still on disk. It is not a broken feature.
2. Ambiguous import: `useSeo.js` and the tests imported `@/content/pages` without an extension, while both `pages.js` and the retired `pages.json` exist. This resolved to `pages.js` only because of Vite's extension order.
3. `npm run cleanup` had no safety check against deleting a file that is still imported.

## Risks

- **Deleting files:** files on the owner's computer can't be deleted from this session. The cleanup command has to be run locally. A safety check was added, and the deletion was rehearsed on a copy.
- **Competitor and buyer facts change quickly:** every directory entry carries sources and a last-verified date.
- **Payment figures:** shown only where a public source states them, labelled as self-published or reported.
