# 90-day organic growth plan (Dec 2026 – Feb 2027)

**Baseline:** Search Console, 17 Nov – 1 Dec 2026. 517 impressions, 2 clicks, average position 24.6. 87 pages indexed, 214 not indexed.

**Targets you named:** 10k impressions a month, 200–300 clicks and a 2–3% CTR.

**Honest read:** these targets are aspirational. They mean roughly 10× the current impressions and 100× the current clicks. The plan below is what can be controlled. Results depend on Google, competitors and demand, and none of them are promised.

## Weeks 0–2: ship and clean up

- [ ] Deploy the 4 Dec changes (after approval). Run the live checks in SEO_DEPLOYMENT_CHECKLIST.md.
- [ ] Search Console:
  - resubmit the sitemap
  - request indexing for the 5 changed pages
  - fill in the 13-URL indexing worksheet
- [ ] Check the Cloudflare dashboard for any redirect rules that duplicate the Worker's redirects.
- [ ] Measure: in Search Console, compare positions for the "sell company data" cluster and the restored USA URL after about 14 days.

## Weeks 2–6: content depth on proven queries

- [ ] **`/sell-your-data`** (main transactional page, position ~50):
  - add an FAQ on sale vs licence
  - add a short "who buys company data" block linking to the hub and the USA guide
  - keep it distinct from the how-to article
- [ ] **Buyer directory:**
  - verify micro1, Mercor, Nyne and SourceX against their own sites
  - add only those with a documented route for companies, with sources and dates
  - re-check Mode, Protege, Defined.ai and DataMine on their primary pages
- [ ] **Industry pages** (e-commerce at 7, manufacturing at 23.5):
  - add a "what to remove first" section
  - add a link to the how-to guide
- [ ] **Exclusivity insight** (14 impressions): add an FAQ on how exclusivity works for a defined dataset.

## Weeks 6–12: authority and CTR

- [ ] **Brand:** consistent "Muffin Data" mentions on LinkedIn, Crunchbase and the company profile pages you control. This helps disambiguate from muffindata.com. No paid or fake links.
- [ ] **One genuinely citable asset:** a dated, sourced "state of company-data buying programmes" update, refreshed monthly. Its value is that it is kept current.
- [ ] **Titles and descriptions:** for pages in positions 5–15 with below-average CTR, rewrite the title and description once. Then wait 3–4 weeks before judging.
- [ ] **Canada page:** reconsider a dedicated page only if Canada queries reach a meaningful share and distinct Canadian content can be written.

## What we will not do

- Doorway city or country pages.
- Invented volumes, case studies or customers.
- Guaranteed payouts.
- Bought links.
- The Indexing API for ordinary pages.
- Hreflang without localized pages.

## Monthly measurement

| Metric | Source |
|---|---|
| Impressions, clicks, CTR, position: by page, by query cluster, and for US/IN/UK/CA/AU | Search Console |
| Indexed vs not indexed, by reason | Search Console |
| Supplier form starts and submits | GA4. Only if `VITE_GA_MEASUREMENT_ID` is set; consent-gated, so the counts are a lower bound. |
| Core Web Vitals field data | Search Console, once there is enough traffic |
