# SEO implementation report — 25 Nov 2026

This report covers the US SEO brief plus Supplement A-1 (global brand, keywords and homepage reorder). Every change adds to the site. No existing route, form, form schema, database migration, legal term, price, payment term or exclusivity wording was removed or changed.

Backups of every modified file are in `docs/seo-backup-2026-11-25/` (with a `.bak` suffix).

## 1. Baseline audit (before changes)

- **Stack:** React 18 + Vite, prerendered to static HTML (`scripts/prerender.mjs`) and served by a Cloudflare Worker (`wrangler.jsonc`). D1 holds form submissions.
- **SEO system:** per-route metadata lives in `src/content/pages.js`. The prerenderer adds the title, description, a self-referencing canonical, OG/Twitter tags, and Organization, WebSite, WebPage, BreadcrumbList, Service, Article and FAQPage JSON-LD. It also generates `sitemap.xml`. `robots.txt` allows everything except `/api/`.
- **Routes:** 43 before the changes, 47 after.
- **Enquiry routes (reused, not duplicated):** `/sell-your-data` (SellForm) and `/get-a-data-evaluation` (EvaluationForm).
- **Calculator:** already retired. `/calculator` 301-redirects to `/get-a-data-evaluation`, so the USD/calculator item doesn't apply.
- **Analytics:** the codebase has no GA4 or Search Console tag (index.html only has a placeholder comment), and the cookie policy states that no analytics cookies are used. I added nothing.
- **Pre-existing test failure:** `no calculator code or links remain in src/` fails because the retired files (CalculatorPage.jsx, GetAQuote.jsx, pages.json and others) are still on disk. Running `npm run cleanup` removes them. This is unrelated to these changes.

## 2. Existing pages reused instead of creating competing URLs

The brief says to improve an existing page rather than create a competing URL.

| Brief URL | Existing page that already serves the intent | Action |
|---|---|---|
| /sell-company-data | /sell-your-data ("Sell Your Company's Data to Muffin Data") | Added B1's "What we need to know first" block and links to the new guides |
| /industries/accounting | /industries/finance-accounting | Kept as is |
| /industries/saas | /industries/technology-software | Kept as is |
| /industries/manufacturing, /legal, /logistics, /real-estate | /industries/manufacturing, /legal-professional-services, /logistics, /real-estate-construction | Kept as is |

## 3. New pages (one template, `src/pages/Guide.jsx`; copy in `src/content/guides.js`)

| URL | Title | Primary intent |
|---|---|---|
| /sell-data-to-ai-companies | Sell or License Business Data for AI \| Muffin Data | sell data to AI companies; AI training data buyers |
| /monetize-business-data | Monetize Your Company's Historical Data \| Muffin Data | monetize business data; license historical company data |
| /us-data-protection | US Data Licensing & Privacy Safeguards \| Muffin Data | business data privacy (US); licensing safeguards |
| /data-buying-companies | Data Buying Companies: Finding Legitimate Buyers \| Muffin Data | data buying companies; who buys company data |

Every new page has:

- one H1
- a unique title and a 140–160-character description
- a self-referencing canonical and a BreadcrumbList
- an FAQPage schema built only from the FAQs visible on that page (no promise of rich results)
- a sitemap entry
- the CTA "Request a Data Assessment" (or a page-specific variant), linking to the existing `/get-a-data-evaluation` form
- reassurance near the CTA that no raw files are needed and that an enquiry guarantees nothing

The new pages use US spelling. The rest of the site still uses UK spelling.

## 4. Other changes

- **Homepage reorder:** "Turn years of work into a new revenue stream. Sell it to us and get money for your old stack." (`#revenue`) now sits directly above "AI has learned from the public web…". The JSX blocks were moved unchanged: same IDs, anchors, copy, classes and animations. All other sections keep their order. A new test asserts the order.
  - Visual side effect: the hero and the moved section both have dark backgrounds, so two dark bands now sit back to back. The hero's bottom border separates them.
- **Homepage meta:** the title is now "Muffin Data | Global Business Data Acquisition". The description is now "Muffin Data evaluates and acquires eligible business datasets…". These are mirrored in index.html.
- **About:** added factual "what we do / datasets we consider / how to contact" blocks, plus an "official website" note saying Muffin Data is not affiliated with the separate Muffin Data presence at muffindata.com.
- **Internal links:**
  - The footer Resources column links all four new pages. The main navigation is unchanged.
  - Contextual links were added from /sell-your-data, /global-data-acquisition and /trust-governance.

## 5. Not implemented — needs founder or legal approval, or research

1. **Regional buyer directories** (`/data-buying-companies/india|usa|canada|north-america|worldwide`) and **/top-paying-companies-for-data**. Each named company needs verified official sources and a last-verified date, and comparable public payment data. Listing competitors (for example Mode and DataMine) is also a business decision. Without that research these would be thin or doorway pages, so the central guide was published without named companies.
2. **Live SERP, keyword volume and competitor checks.** No Search Console or keyword-tool access was available. No volumes, difficulty or rankings are claimed. The competitor notes in the brief were not re-verified.
3. **Optional qualification fields** (US state, date range, source systems, rights status). These would change `shared/schemas.js`, the forms and the D1 schema, so they need approval.
4. **Organization `sameAs`.** No official social profiles were found, so none were added.
5. **Legal review of /us-data-protection.** It lists US frameworks (CCPA/CPRA, HIPAA, GLBA, FERPA, COPPA, FTC Act §5, the federal bulk sensitive-data rule, state data-broker laws) as examples only. Counsel should also confirm whether Muffin Data's own resale activity triggers data-broker registration in any state.
6. **Search Console.** Verify the domain (DNS), submit `/sitemap.xml`, and request indexing of the four new URLs after deploying.
7. **B8 homepage headline** ("Your Company's Data Could Have Commercial Potential"). Not added, because the existing hero and revenue sections already carry the same message and adding it would duplicate it.

## 6. Tests

- `npm test`: 28 passed, 1 pre-existing failure (see §1). New tests cover the guide routes and metadata, banned guarantee phrases, and the homepage order.
- `npm run build`: 47 pages + 404 + sitemap prerendered.
- Headless screenshots were taken at desktop (1366 px) and mobile (390 px) for the new pages and the homepage.
- I did not deploy anything. Run `npm run dev` to review locally, and `npm run deploy` only when you approve.
