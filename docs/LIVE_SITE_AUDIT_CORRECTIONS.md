# Live site audit corrections (25 Nov 2026)

## Root cause

**The live site (https://muffindata.online) is still running the build deployed before any of the SEO work.**

Evidence collected on 25 Nov 2026:

- **Live sitemap:** 43 URLs, none of the 10 new SEO pages.
- **Live homepage:** still has the old title ("Muffin Data | We Buy Business Data Worldwide"), the old eyebrow and the old section order.

**None of the changes in this or earlier reports is live until `npm run deploy` is run.** A successful local build doesn't update production.

## Issue-by-issue

| # | Issue | Previous condition | Code change and exact files | Test performed | Result | Fixed locally | Verified live |
|---|---|---|---|---|---|---|---|
| 1 | Homepage order | **Live:** AI section above "Turn years of work…". **Source (round 1):** I had moved the wrong section, "Turn years of work… Sell it to us and get money for your old stack." (`#revenue`). The section titled exactly **"Sell it to us. Get money for your old stack."** is `ProtectionFlow` (`#protection`), which was further down. | `src/pages/Home.jsx`: restored from the original, then **only** `<ProtectionFlow />` moved to sit directly above the AI section (with a 1 px decorative divider after the dark hero). `#revenue` is back in its original place. IDs, copy, animations and links unchanged. `tests/site.test.js`: order test rewritten. | Unit test on source order; headless Chrome screenshots at 1366, 768 and 390 px | Pass. Order: Hero → Sell it to us → AI → Turn years of work → Industries… | Yes | **No**: needs deploy |
| 2 | Calculator references | **Live:** Privacy and Cookie policies checked on 25 Nov contain **no** calculator text. Their only JavaScript mention is "Forms require JavaScript — or email…" (the no-JS notice, not calculator-related). **Repository:** 29 dead calculator-era files on disk, none imported or built. | Cleanup is already in `scripts/remove-retired-files.mjs` (with a safety check). **File deletion on your computer is pending:** your computer was disconnected during this session. Run `npm run cleanup` (see `CALCULATOR_REMOVAL_FINAL_AUDIT.md`). | Rehearsed cleanup on a copy; then 35/35 tests pass; build output searched for "calculat" and "₹" | Pass on the copy | Code ready; **deletion pending** | Live has no calculator UI; the `/calculator` URL 301-redirects |
| 3 | GA4 | Not present anywhere (no tag, no banner). | New `src/lib/analytics.js`, `src/components/layout/CookieConsent.jsx`; changes to `Layout.jsx`, `Footer.jsx`, `useSubmission.js`, 5 form files (`data-form`), `public/_headers` (CSP), `.env.example`. **No Measurement ID configured; none invented.** | 9 unit tests; 11 browser scenarios + buyer-form check (`GA4_FINAL_VERIFICATION.md`) | All pass | Yes (inactive until the ID is set) | **No** |
| 4 | Cookie and Privacy Policy | Live Cookie Policy says no analytics and no banner. That's accurate today, because GA4 is not live. | Drafts only: `docs/legal-review/COOKIE_POLICY_DRAFT.md`, `PRIVACY_POLICY_DRAFT.md` (GA4, purposes, Google processing, consent, withdrawal, contact; no calculator). **Not published**, per your instruction. | Review | — | Drafts ready | No (publish after lawyer review, **before** setting the GA4 ID) |
| 5 | Supplier and buyer forms | Not audited | No form or database change. Audit and proposals: `FORM_DATABASE_FINAL_AUDIT.md`, `FORM_AND_DATABASE_AUDIT.md`, `PROPOSED_*_FORM_FIELDS.csv`, `DATABASE_MIGRATION_PROPOSAL.md` | Schema unit tests; browser check of client validation on the buyer form; analytics leak test | Pass | Audit done | Production not touched |
| 6 | Regional directories | Missing live | Already in source (round 2) | Route, sitemap and content tests | Pass | Yes | **No** |
| 7 | Search Console | Not verified | `SEARCH_CONSOLE_READINESS.md` | SEO validator on the build | Pass | Ready | Needs your Google account |
| 8 | Legal pack | — | `docs/legal-review/*` (7 files) | — | — | Ready for counsel | No lawyer approval claimed |
