# SEO implementation changelog: 4 December 2026

**Status:** all changes below are implemented, built and tested locally. None of them are deployed. To deploy, run `npm run deploy`, which builds, runs the release checks and then deploys, but only after approval.

---

## Phase 1: canonical and redirect repair

`shared/canonical.js`:

- `/x/index.html`, `/x.html`, `/index.html` and `/404.html` now return a single **301** to the clean URL.
- Previously the assets layer answered these with a **307**, and that turned into a two-hop chain on the http and apex hosts.
- Query strings are kept on host redirects.

`worker/index.js`:

- `/404` is now served with a real **404** status. Previously it was a soft 200.

Verified as already correct, so no change was made:

- All four host/protocol variants send a one-hop 301 to `https://www`, with the query string kept.
- POST requests to `/api/*` are never redirected.
- Retired API endpoints return 410.
- Internal HTML contains no parameter links.

---

## Phase 2: sitemap and build sync

- **New release suite:** `tests/release/seo.release.js` (18 checks), run with `npm run test:release`.
  - Inventory is derived from `src/routes.js` and `src/content/pages.js`; nothing is hard-coded.
  - It checks for stale or orphan HTML, an exact sitemap match, unique titles and descriptions, a single H1, JSON-LD validity, internal links, orphans and lastmod.
  - It now also checks structured-data parity.
- `npm run deploy` now runs `build → test:release → wrangler deploy`, so a stale or inconsistent build cannot be deployed. `npm run verify:release` runs the build and checks without deploying.
- **lastmod** is taken only from a real content date (`updated` or the article `date`). There are no build dates.
  - The future-date check allows for timezones (UTC+14), so a 4 Dec IST edit is not rejected on a 3 Dec UTC build machine.

---

## Phase 5: regional pages

**Restored** `/data-buying-companies-usa` as a distinct US seller's guide:

- **Content:**
  - a compact US directory table
  - federal checkpoints: HIPAA, GLBA, FERPA, COPPA, the DOJ bulk-data rule (28 CFR Part 202) and the FTC Act
  - state privacy and data-broker laws
  - contract restrictions
  - the US sale process
  - US sector links
  - US FAQs
- **Overlap with the hub:** 15% of 5-word shingles (Jaccard 5%).
- **Redirect:** removed from `shared/redirects.js`. The tests cover the restored 200 and the remaining 301s.

Hub (`/data-buying-companies`):

- The US card is shortened and links to the new guide.
- New separate cards for Australia (APP 8 / s16C), the United Kingdom (UK GDPR, DPA 2018 and PECR as amended by DUAA 2025) and the EU/EEA (GDPR, plus the Data Act from 12 Sept 2025).
- New UK/EU/AU FAQ. The USA FAQ moved to the USA page.

Other regional pages:

- Canada, North America and Worldwide stay 301'd to the hub.
- No Australia, UK or EU pages were created, because there is no query demand and no distinct content (avoiding doorway pages).
- No hreflang was added, because no localized equivalents exist.

Internal links to the USA guide were added from the hub, India, Top-paying and Global data acquisition pages.

`Guide.jsx` has a new `compact` directory mode, so regional pages don't duplicate the hub's full profiles.

---

## Phases 6–7: homepage and content

- **Home title:** "Muffin Data | We Buy Business Data for AI Training"
- **Home H1:** "We Buy Business Data for AI Training. From Every Industry, Worldwide."
- **Home description:** rewritten, 151 characters.
- **How-to-sell insight:** expanded with:
  - can you sell
  - buyer types
  - sale vs licence
  - mistakes
  - startups and historical data
  - a labelled hypothetical example
  - where to start
- **Closing-business insight:** expanded with:
  - what closing businesses hold
  - authority in insolvency
  - a closure timeline
  - a labelled hypothetical scenario
- **Article enhancements:** articles now support `updated` (shown as "Updated …" and used for `dateModified`/lastmod), lists and internal links.

---

## Phase 8: buyer re-verification

- **OpenAI Data Partnerships:** the page, checked 4 Dec 2026, says the programme is "not accepting submissions at the moment".
  - Relabelled from *programme* to *potential buyer*, with a per-entry verified date.
  - FAQ answers on the hub, USA and India pages corrected.
- Entries now support an individual `verified` date. Unchanged entries keep the 25 Nov 2026 date; nothing was re-dated without a re-check.

---

## Phase 9: structured data

- **New** `shared/structured-data.js`: one generator for JSON-LD and og:type.
- Used by `scripts/prerender.mjs` (static HTML) and by `src/hooks/useSeo.js` (client navigation).
- Before this change, client navigation left the previous page's JSON-LD and og:type in place.
- The client robots meta now matches the static robots meta (`max-image-preview:large`).
- The refactor produces byte-identical JSON-LD for every page, checked by diffing builds.

---

## Phases 10–11: performance and analytics

- **Performance:** Lighthouse lab runs. No code change. See SEO_TEST_RESULTS.md.
- **Analytics:** audited. No change needed. Conversion events fire only on a confirmed server `ok`. Only the form type and path are sent, never field values.
