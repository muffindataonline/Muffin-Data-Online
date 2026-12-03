# Google Search Console setup — muffindata.online

**Status:** none of these steps has been done. No Search Console or Google account access was available in this session, so no verification, sitemap submission or indexing request has happened.

## 1. Verify the property (DNS — recommended)

1. Go to https://search.google.com/search-console and choose **Add property**, then **Domain**, and enter `muffindata.online`.
2. Copy the TXT record Google shows (`google-site-verification=…`).
3. In Cloudflare, open **DNS** for muffindata.online and **Add record**:
   - Type: TXT
   - Name: `@`
   - Content: the copied value
   - TTL: Auto
4. Back in Search Console, click **Verify**. DNS can take a few minutes to propagate.

A Domain property covers http, https, www and non-www. **Since 28 Nov 2026 the preferred URL is `https://www.muffindata.online`**: http and apex URLs 301 to it in one hop (`shared/canonical.js`, run for every request by the Worker), and all canonicals and sitemap entries use it. See `docs/SEO_INDEXING_REPAIR_2026-11-28.md`.

## 2. Submit the sitemap

Go to **Sitemaps**, enter `sitemap.xml` (the full URL is `https://www.muffindata.online/sitemap.xml`) and click **Submit**. The sitemap lists every indexable page (53 after this round) and no calculator URL.

## 3. Inspect and request indexing (after deploy)

Use **URL Inspection** for each of these, then **Request indexing** once each page shows as live:

- https://www.muffindata.online/
- /sell-your-data
- /sell-data-to-ai-companies
- /monetize-business-data
- /us-data-protection
- /data-buying-companies
- /data-buying-companies-india
- /data-buying-companies-usa
- /data-buying-companies-canada
- /data-buying-companies-north-america
- /data-buying-companies-worldwide
- /top-paying-companies-for-data
- /about

For each one, check:

- "URL is on Google" or "URL can be indexed"
- user-declared canonical = Google-selected canonical
- no noindex

You can also run `npm run indexnow` after deploying to notify Bing and Yandex.

## 4. Reports to review weekly

- **Performance**, with the query filter `muffin data` (branded) and the filter "doesn't contain muffin" (non-branded). Track impressions, clicks, CTR and average position.
- **Performance**, by **Country** (India, United States, Canada) and by **Page** for the new directory URLs.
- **Pages** (indexing): indexed vs not indexed, and the reasons.
- **Core Web Vitals** and **HTTPS**.
- **Enhancements:** FAQ and Breadcrumbs structured-data validity. FAQ rich results are not guaranteed.

## 5. Conversions

The site has no analytics tag (the cookie policy states no analytics cookies are used). Organic conversions can be counted from the D1 submissions table by date and form type. Adding GA4 would also require a cookie-policy change and a consent mechanism, so it needs founder approval.

## 6. Milestones (monitoring, not guarantees)

- **Day 30:** all priority URLs indexed; branded "Muffin Data" impressions recorded.
- **Day 60:** first non-branded impressions for directory pages; fix any indexing exclusions.
- **Day 90:** compare CTR by page; refresh directory entries (re-verify sources and update the last-verified date).

No ranking, indexing or traffic improvement is claimed until Search Console data shows it. The generic query "Muffin" is ambiguous, and no position for it is expected or promised.
