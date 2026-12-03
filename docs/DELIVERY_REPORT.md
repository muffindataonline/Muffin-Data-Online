# Muffin Data — website relaunch: delivery report

**Date:** 23 November 2026  **Scope:** the "Master Claude Prompt — Muffin Data" brief  **Deployment status:** **not deployed.** The code is updated in the local project folder only (see §14).

---

## 1. Audit findings (the site before this work)

| Area | Finding |
|---|---|
| Architecture | React 18 + Vite + Tailwind v4, prerendered per route (good for SEO), served by a Cloudflare Worker with D1 and Resend. Solid; kept. |
| Pages | 21: Home, How licensing works, Data we license, **Calculator**, Operating / Acquired-dormant / Closing companies, Industries (single page, 7 sectors), Trust + 3 trust sub-pages, About, For AI labs, Refer a company, FAQ, Contact, Get a quote, Privacy, Terms, Disclaimer. |
| Positioning | Mixed "licensing" and "selling" messages. Some copy was India- and ₹-first. The site did not say "We buy business data" prominently. |
| Navigation | "Data licensing" and "Data partnership" dropdowns, Trust, About, "Get a quote" CTA. No industries directory, global page, purchase policy, exclusivity page or insights. |
| Forms | 2-step quote form (`/api/quotes`), referral form, contact form. No country selector, rights questions or exclusivity questions. |
| Calculator | Client-side valuation calculator in ₹: page, component, slider controls, config, methodology doc, unit tests, `WebApplication` schema, and links in the nav, footer, FAQs, home page, 404 page, metadata and sitemap. |
| SEO | Good base: unique titles, canonicals, BreadcrumbList, FAQPage, sitemap, robots.txt. Gaps: no Organization/WebSite/Service/Article schema per page, no industry landing pages, and messaging misaligned with the target keywords. |
| Claims | The home page promised "paid within 7 weeks" and "paid according to the data points". The brief says not to advertise guaranteed payment, so both were removed (see §4). |
| Redirect bugs | `src/config/site.js` had self-referential redirects. The Worker redirected `/how-it-works` and `/ai-developers` to old pages, and the brief needs both URLs as live pages. |
| Config note | `wrangler.jsonc` binds the same D1 database twice. The second binding (`muffin_data_db`, `remote: true`) is unused by the code and forces `wrangler dev` to sign in to Cloudflare. I left it unchanged; consider removing it. |
| Broken links | None found in the built site. |

## 2. Pages created (43 prerendered + 404)

| Section | URL |
|---|---|
| Home | `/` |
| Sell your data (Form A) | `/sell-your-data` |
| Get a data evaluation (Form B) | `/get-a-data-evaluation` |
| Industries directory | `/industries` |
| 17 industry landing pages | `/industries/manufacturing`, `finance-accounting`, `healthcare`, `retail-ecommerce`, `technology-software`, `logistics`, `education-research`, `real-estate-construction`, `hospitality`, `energy`, `agriculture`, `automotive`, `telecommunications`, `legal-professional-services`, `human-resources`, `customer-support`, `other-industries` |
| Global data acquisition (country selector) | `/global-data-acquisition` |
| What data we buy | `/what-data-we-buy` |
| How it works (7 stages) | `/how-it-works` |
| Our purchase policy | `/data-acquisition-policy` |
| 24-month exclusivity | `/exclusivity-agreement` |
| Data partners (Form C) | `/data-partners` |
| AI developers (Form D) | `/ai-developers` |
| Trust & governance | `/trust-governance` |
| About us | `/about` |
| Insights + 6 original articles | `/insights`, `/insights/<slug>` |
| FAQs (30) | `/faq` |
| Contact | `/contact` |
| Legal | `/privacy-policy`, `/terms-of-use`, `/data-submission-terms`, `/cookie-policy` |

The industry pages share one template, but each page's text is written separately (unique intro, why it's valuable, 7–11 assets, company types, ownership considerations, evaluation focus, 3 FAQs, related links). A test checks that no page is thin.

## 3. Design changes
- Brand palette from the brief: white, #F5F5F3, charcoal #252525, grey #707070, gold #C9A24A, light gold #E8D9B4. A darker gold (#7D6020) is used for small text so it meets WCAG AA contrast.
- Fonts: **Manrope** for headings and **Inter** for body text, both self-hosted. Inter Tight and JetBrains Mono were removed.
- The new SVG "global acquisition" visual shows companies in each region flowing to Muffin Data, then evaluate → agree in writing → acquire. There are no stock photos or robot illustrations.
- There are also the 7-stage process diagram, industry card grids, value-factor grid, exclusivity distinctions (A–E) and a gold CTA band.
- The header has 5 groups covering all 13 sections, a "Get a data evaluation" link and a gold **Sell your data** button. The mobile menu has a 2-column industries grid. The footer is rebuilt with the 6 columns from the brief.
- Accessibility: axe-core WCAG 2 A/AA checks pass with 0 violations on the key pages. Lists are now semantic, contrast meets AA, there is a skip link, and focus states are visible.

## 4. Content changes
- The home H1 and copy are exactly as specified: "We Buy Business Data. From Every Industry. Across the Globe." The primary CTA is "Sell your data to Muffin Data" and the secondary is "Get your data evaluated", with the trust statement.
- All home sections from the brief §11 are included: industries, data types, why sell, exclusivity, process, eligibility, global submissions, FAQs and the final "WE BUY YOUR DATA." CTA.
- **Removed claims:** "paid within 7 weeks", "pay you according to the data points" and "no revenue share". The brief prohibits advertising fixed prices or guaranteed payment before terms are agreed. If you want a payment timeline, put it in each signed agreement.
- No competitor or AI-lab names, logos, testimonials, certifications or office locations appear anywhere (brief §10, §17, §18).
- The notice "an enquiry is not a sale / licence / exclusivity" appears on the forms, the policy, FAQs, terms, footer and acknowledgement emails.

## 5. Form functionality
- **Form A — Sell Your Data:** all 30 fields from the brief, in 3 validated steps (company → data → rights & terms). It has a business-email check (free webmail is rejected), a phone number with country code, a 200-country and territory selector plus state/region, multi-select data types and formats, the rights and exclusivity questions, consent, and a Data Submission Terms acknowledgement. It accepts descriptions and documentation links only, with no raw data uploads. Industry and country can be pre-filled from industry pages and the global page.
- **Form B — Evaluation**, **Form C — Partner**, **Form D — AI developer** and **Contact** are complete.
- **API:** `POST /api/submissions/:kind` uses one shared Zod schema for each form on both the client and the server. Submissions are stored in the new D1 table `submissions` (migration 0004). The team gets an email and the sender gets an acknowledgement. There is a honeypot, a rate limit of 6 per hour per hashed IP, an origin check and a 48 KB size limit.
- **Tested locally:** I submitted the Sell form end to end in a headless browser on desktop. All 5 endpoints accepted valid data, returned field errors for bad data, and returned 403 for another origin, 405 for GET and 429 when rate-limited. The honeypot works and rows were written to D1. Emails were *not* tested because no Resend key was available here.
- **Not built:** file attachments. These need an R2 bucket plus malware and size controls. The links field covers this for now.

## 6. Data acquisition policy
`/data-acquisition-policy` covers the H1 and copy as specified, the 8 post-submission steps, the "Important" notice, the 8 policy points, the 19 value factors in plain English (`#valuation`), data rights and eligibility (`#rights`, including the list of records needing special care) and the exclusivity summary.

## 7. 24-month exclusivity wording
`/exclusivity-agreement` and the home section use the brief's wording. Exclusivity applies only to the dataset identified in a signed agreement, starts on the agreed commencement date tied to completion and payment, and covers all 6 conditions, the A–E distinctions and all 20 agreement terms. It never applies to submissions. The page notes that a blanket restriction is not enforceable everywhere and that legal review is needed.

## 8. Legal documents prepared (`docs/legal-drafts/`)
1. Data Purchase Agreement, with ownership (Option A) or licence (Option B) and Schedules 1–4
2. 24-Month Exclusive Data Acquisition Schedule
3. Mutual NDA
4. Data Seller Declaration
5. Data Ownership and Rights Declaration
6. Dataset Evaluation Form (internal, scoring all 19 value factors)
7. Dataset Delivery and Acceptance Form
8. Purchase Proposal Template (non-binding)
9. Payment and Invoice Procedure (KYC, call-back bank verification)
10. Data Processing and Security Schedule

All of these are **drafts for legal review**. None is a final contract.

Website legal pages were rewritten: Privacy Policy (global, no compliance claims), Terms of Use, **new** Data Submission Terms and **new** Cookie Policy. The old Disclaimer now redirects to the Terms.

## 9. SEO implementation
- Unique titles and descriptions on all 43 pages, using the exact home and Sell page metadata from the brief and unique metadata for each industry page.
- Canonical URLs, Open Graph and Twitter tags (with `og:type` set to article for Insights), and visible breadcrumbs with matching BreadcrumbList schema.
- JSON-LD:
  - **Organization** with **ContactPoint**, and **WebSite**, on the home page
  - **WebPage** on every page
  - **Service** on the Sell page and industry pages
  - **Article** on Insights articles
  - **FAQPage** on `/faq`
- Sitemap with all 43 URLs (no calculator), `robots.txt` (blocks `/api/`) and a proper HTTP 404 for unknown URLs.
- Retired URLs are 301-redirected to their closest replacement, for example `/calculator` → `/get-a-data-evaluation` and `/get-a-quote` → `/sell-your-data`. The full map is in `shared/redirects.js`.
- Keywords are used naturally in headings and copy, without keyword stuffing.

## 10. Google indexing readiness: what you need to do
These steps need your Google and Cloudflare accounts, so they have **not** been done.
1. **Domain verification:** in Search Console, add the *Domain* property `muffindata.online` and add the TXT record it gives you in Cloudflare DNS. This is recommended over the HTML tag (there is a placeholder comment in `index.html` if you prefer the tag).
2. **Sitemap:** after deploying, submit `https://muffindata.online/sitemap.xml`.
3. **URL inspection:** request indexing for `/`, `/sell-your-data`, `/industries` and two or three industry pages.
4. **Indexing and canonical checks:** after a few days, check "Pages" for "Duplicate without user-selected canonical" (none expected) and confirm the old URLs show as "Page with redirect".
5. **Crawl errors:** watch for 404s on old URLs not covered by the redirect map.
6. **Core Web Vitals:** monitor the CWV report after 28 days of field data.
7. **Performance:** monitor queries such as "sell business data" and "companies that buy business data".

## 11. Performance results
- Every page is prerendered HTML, so content is visible without JavaScript.
- Main JavaScript bundle: about 92 KB gzipped. Each page loads its own code separately.
- Fonts are self-hosted, there are no third-party scripts or trackers, and the CSP stays strict (`script-src 'self'`).
- I did not run a Lighthouse audit against the live domain because the site isn't deployed. Run PageSpeed Insights after deploying.

## 12. Remaining work requiring owner credentials
- **First, run `npm install` then `npm run cleanup`** in the project folder. This deletes the 35 retired files (calculator, licensing-era pages, unused components). They could not be deleted remotely, and until they are removed one test reports them.
- `wrangler login`, then `npm run db:migrate:remote` (**required**: the forms need the new `submissions` table), then `npm run deploy`.
- Check that the `RESEND_API_KEY` and `IP_SALT` secrets are set and that the domain is verified in Resend, then send one real test submission per form.
- Do the Search Console steps in §10.
- Optional: an R2 bucket for document uploads, and a CRM integration (currently D1 plus email).
- Set `SITE.legalEntity` and `SITE.jurisdiction` in `src/config/site.js` to your registered entity and chosen governing law.

## 13. Remaining work requiring legal review
- All 10 drafts in `docs/legal-drafts/`, in particular exclusivity enforceability (competition law and restraint of trade), liquidated damages, and international data transfers.
- The website Privacy Policy, Terms of Use, Data Submission Terms and Cookie Policy, for each country you operate in.
- The FAQ answers, to keep them consistent with your final agreements.
- Whether the 24-month exclusivity, payment and refund mechanics work for your target markets.

## 14. Deployment status
**Not deployed.** The source code was updated in `C:\Users\nitin\Development\projects\muffin-data-react-js\muffin-data-js`. It builds cleanly (43 pages), 17/17 tests pass, and it was checked locally with `wrangler dev`. The live site at muffindata.online still shows the previous version until you run the deploy steps in §12.

---

## Update — 23 November 2026 (round 2)
- **Localhost error fixed:** the site no longer depends on `@fontsource-variable/manrope`; it uses the fonts already installed (Inter, Inter Tight, JetBrains Mono), matching the live site.
- **Live-site look restored:** original palette (#F4F4F2, #242424, gold #C9A24A, champagne), Inter Tight headings, monospace eyebrows and buttons, faint data grid on dark bands.
- **Homepage now includes the live site's animated sections**, re-worded for the purchase model: the "Sell it to us. Get money for your old stack." six-step data-protection animation; the "Turn years of work into a new revenue stream" section with the records → de-identify → ready-to-acquire animation; the public-web vs private-records bars; the safeguards manifest; and organisation stages.
- **Globe:** India, China, Japan and Singapore added, with pulsing nodes and animated data flows.
- **What data we buy:** an interactive "Your tools already hold a dataset" section (Slack, Microsoft Teams, Gmail, Outlook, Jira, Asana, Trello, Zoho, Google Drive, SharePoint, Notion, Confluence, Salesforce, HubSpot, Freshdesk, Zendesk, Tally, QuickBooks, GitHub, GitLab) with a live dataset profile. Monogram tiles are shown; official logo files can be dropped in (README §5).
- **Favicon:** new SVG favicon plus 16/32/48 ICO, 32/16/64 PNG, Apple touch icon, 192/512 and maskable icons, wired into `index.html` and the web manifest.
- **SEO / indexing:** sitemap link tag, updated What-data-we-buy metadata, IndexNow key and `npm run indexnow` script.
