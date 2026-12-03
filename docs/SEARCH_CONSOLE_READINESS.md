# Search Console readiness

## Checked on the local build (identical to what will deploy)

| Check | Result |
|---|---|
| Sitemap `/sitemap.xml` | 53 URLs = exactly the 53 indexable pages; no calculator or retired URL |
| robots.txt | `Allow: /`; `Disallow: /api/`; `Sitemap: https://muffindata.online/sitemap.xml` |
| Canonicals | 53/53 self-referencing, apex `https://muffindata.online` |
| Noindex | None on indexable pages (the 404 page isn't in the sitemap) |
| Duplicate titles or descriptions | None |
| One H1 per page | 53/53 |
| Broken internal links / orphans | None / none |
| Structured data | All JSON-LD parses: Organization, WebSite, WebPage, BreadcrumbList, Service, Article, FAQPage (visible FAQs only) |
| Redirects | www → apex 301 (Worker); retired URLs (incl. `/calculator`) 301 to live pages; trailing slashes dropped (`html_handling: drop-trailing-slash`) |
| HTTPS | Served by Cloudflare. Confirm "Always Use HTTPS" is on in Cloudflare → SSL/TLS → Edge Certificates |

## Live site today

The live site has the old 43-URL sitemap. **Deploy first**, then:

1. Open `https://muffindata.online/sitemap.xml` and confirm it lists 53 URLs, including `/data-buying-companies-india`.
2. Open `https://muffindata.online/robots.txt`.
3. Spot-check one new page's page source for `<link rel="canonical"`.

## Your steps (Google account required — not done, no evidence claimed)

1. **Verify the domain.** In Search Console, choose Add property → **Domain** → `muffindata.online`. Copy the TXT record. In Cloudflare → DNS, add a TXT record with name `@` and that value. Then click Verify.
2. **Submit the sitemap.** Sitemaps → enter `sitemap.xml` → Submit. Check the status says "Success" and shows 53 discovered URLs.
3. **Inspect and request indexing** for:
   - `/`
   - `/sell-your-data`
   - `/sell-data-to-ai-companies`
   - `/data-buying-companies`
   - `/data-buying-companies-india`, `-usa`, `-canada`, `-north-america`, `-worldwide`
   - `/top-paying-companies-for-data`
   - `/about`

   For each, check that Google's chosen canonical matches yours.
4. Optionally, after deploying, run `npm run indexnow` to notify Bing.
5. **Weekly:** in the Performance report, filter queries containing `muffin data` (branded) and not containing `muffin` (non-branded). Check Pages (indexing), Core Web Vitals and Enhancements (Breadcrumbs, FAQ).

More detail is in `GOOGLE_SEARCH_CONSOLE_SETUP.md`.
