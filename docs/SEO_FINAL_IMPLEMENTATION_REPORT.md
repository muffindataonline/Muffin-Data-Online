# SEO final implementation report (25 Nov 2026)

This round continues the work in `SEO_IMPLEMENTATION_REPORT.md`. Nothing was deployed.

Backups of every file changed in this round are in `docs/seo-backup-2026-11-25-round2/`. The first-round backups are unchanged.

## 1. Pages created

All six pages use the existing guide template (`src/pages/Guide.jsx`). Their copy is in `src/content/guides.js` and the directory data is in `src/content/buyers.js`.

| URL | Primary keyword | Title |
|---|---|---|
| /data-buying-companies-india | data buying companies in India | Data Buying Companies in India: Buyers to Research \| Muffin Data |
| /data-buying-companies-usa | data buying companies in USA | Data Buying Companies in the USA: Who Buys Data \| Muffin Data |
| /data-buying-companies-canada | data buying companies in Canada | Data Buying Companies in Canada: Buyers to Research \| Muffin Data |
| /data-buying-companies-north-america | data buying companies in North America | Data Buying Companies in North America \| Muffin Data |
| /data-buying-companies-worldwide | top data buying companies in the world | Data Buying Companies Worldwide: Who to Research \| Muffin Data |
| /top-paying-companies-for-data | top paying companies for data | Top Paying Companies for Data: What Is Public \| Muffin Data |

The full keyword map is in `SEO_KEYWORD_MAPPING.csv`.

## 2. Existing files modified

- `src/pages/Guide.jsx`: added the directory cards, the classification legend and method, and the payment table with sources.
- `src/content/guides.js`: the six new pages. The hub `/data-buying-companies` now links to every regional directory and to the payments page.
- `src/pages/Home.jsx`:
  - The hero eyebrow now starts "Muffin Data ·" (brand clarity).
  - A 1 px divider was added at the top of the moved "old stack" section, so the two consecutive dark sections are visually separated.
  - The section order and all copy are unchanged.
- `src/pages/GlobalDataAcquisition.jsx`: links to the regional directories.
- `src/hooks/useSeo.js` and `tests/site.test.js`: explicit `pages.js` import, so it can't resolve to the retired `pages.json`.
- `scripts/remove-retired-files.mjs`: now aborts without deleting anything if any live file imports a retired file.
- `tests/site.test.js`: new directory and calculator tests (see `SEO_TEST_RESULTS.md`).
- New: `src/content/buyers.js` (sourced research register).

## 3. Companies researched (sources and last-verified date on each page)

| Organization | Label | Pages |
|---|---|---|
| OpenAI — Data Partnerships | 1 Verified public acquisition programme | US, CA, NA, IN, WW |
| Mode | 1 Verified public acquisition programme | US, CA, NA, WW |
| Protege | 2 Verified marketplace / supplier programme | US, NA, WW |
| Defined.ai | 2 | US, CA, NA, IN, WW |
| Troveo | 2 | US, NA, WW |
| Datarade | 2 | all |
| AWS Data Exchange | 2 | all |
| Snowflake Marketplace | 2 | US, NA, WW |
| Versos | 2 | CA, NA |
| AIKosh (IndiaAI) | 2 (contribution platform, unpaid) | IN |
| Google, Microsoft, Amazon, Anthropic, Shaip | 3 Potential buyer — direct confirmation required | US, WW |
| DataMine, OpenTrain AI, Eagle Alpha, Gulp Data/FirstParty | 4 Broker / intermediary | various |
| Karya, TELUS Digital, Toloka | 5 Data vendor — not confirmed as a buyer | IN, CA, NA, WW |

These were researched but not listed, because no route for companies to sell existing datasets to them was verified:

- Scale AI, Appen, Innodata, iMerit, Surge AI, Turing, Mercor, micro1, Handshake AI
- Meta, NVIDIA, Google DeepMind

Payment figures appear only where a public source states them. Each is labelled "company's own marketing statement" or "reported by media". No ranking is published. Every other entry says: "Commercial terms are negotiated directly and are not publicly disclosed."

## 4. Metadata and structured data

- Every new page has:
  - a unique title (≤65 characters) and description (120–170 characters)
  - a self-referencing canonical and OG/Twitter tags
  - a single H1 and a BreadcrumbList (Home › Data buying companies › page)
  - FAQPage built only from its visible FAQs
- Organization and WebSite schema on the homepage are unchanged. They already use the name, URL, logo and email. No `sameAs` was added, because no official social profiles were confirmed.
- External directory links use `rel="nofollow noopener noreferrer"`, because listing a company is not an endorsement.

## 5. Calculator removal

- **Live site:** no calculator UI, route, link, numeric output or ₹ value exists. This was verified across all 53 built pages and the sitemap.
  - `/calculator` 301-redirects to `/get-a-data-evaluation`. This is kept so old links don't 404.
  - `/api/calculator` returns 410 Gone.
- **Files to delete:** 29 retired files listed in `scripts/remove-retired-files.mjs`, including every calculator component, its config, library, page, tests and methodology document.
  - None is imported by live code. This is checked by a test and by the script itself.
  - **This session cannot delete files on your computer.** Run `npm run cleanup` once. The deletion was rehearsed on a copy: all tests then pass (26/26), and the build succeeds.
- `src/lib/format.js` (₹ formatting) is calculator-only and is in the cleanup list.
- **Kept:** the README and the first-round delivery report still describe the calculator's removal and redirect. They are historical documentation.

## 6. Internal links

- **Hub** (`/data-buying-companies`, footer-linked) → all five regional pages + payments page.
- **Each regional page** → its related pages (USA ↔ Canada ↔ North America ↔ Worldwide ↔ India ↔ payments).
- **Global data acquisition** → all regional pages.
- No orphan pages. The main navigation was not changed.

## 7. Search Console

- **Done:** nothing. No account access was available.
- **Waiting on access:** verification, sitemap submission, URL inspection and reports. Exact steps are in `GOOGLE_SEARCH_CONSOLE_SETUP.md`.

## 8. Needs founder approval or an external account

1. Run `npm run cleanup` to delete the dead calculator files. After that, all tests pass.
2. Deploy (`npm run deploy`), then the Search Console steps.
3. Keyword volume, difficulty and CPC need a Keyword Planner, Ahrefs or Semrush account. `SEO_KEYWORD_RESEARCH.csv` leaves these columns blank.
4. Analytics (GA4) needs a cookie-policy change and consent. Not added.
5. Initial form fields (US state, date range, ownership status and so on) would change the form schema and database. Not changed. The current forms already avoid raw data.
6. Legal review of the India, Canada and US legal checkpoint lists, which are general information.
7. Re-verify the directory entries regularly (suggested quarterly) and update `VERIFIED_ON` in `src/content/buyers.js`.

## 9. Review locally

```
cd C:\Users\nitin\Development\projects\muffin-data-react-js\muffin-data-js
npm install
npm run cleanup        # one-time: deletes the dead calculator files
npm test               # expect all tests to pass
npm run dev            # http://localhost:5173
npm run build          # full prerender, then: npx wrangler dev  (http://localhost:8787)
```
