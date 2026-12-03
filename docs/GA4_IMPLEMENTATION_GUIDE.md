# GA4 implementation guide

## Summary

GA4 is implemented with Google's official tag (`gtag.js`) and **Basic Consent Mode**. Nothing loads and nothing is sent to Google until a visitor clicks **Accept analytics** (or switches Analytics on and clicks Save).

The whole feature, including the cookie banner, is **inactive until a Measurement ID is configured**. The site deploys and works normally without one.

## Configure the Measurement ID

| Item | Value |
|---|---|
| Environment variable | **`VITE_GA_MEASUREMENT_ID`** (this is a Vite project; the `NEXT_PUBLIC_` prefix only applies to Next.js) |
| Format | `G-` followed by letters and digits, e.g. the ID shown in GA4 → Admin → Data streams → Web. Invalid values are ignored. |
| Where | It's a **build-time** variable. `npm run deploy` builds on your machine, so put it in a file named **`.env.production`** in the project root: `VITE_GA_MEASUREMENT_ID=G-YOURREALID`. If you later build in CI (e.g. Cloudflare Workers Builds or GitHub Actions), add it as a build environment variable there. |
| Secret? | No. A Measurement ID is public by design. No API keys or service-account credentials are used or needed. |
| Git | There is no Git repository yet. If you add one, `.env.production` can be committed or ignored; it holds no secret. |

**Before you set it:**

1. Create the GA4 property and web data stream for `https://muffindata.online`.
2. In GA4 → Admin → Data settings → Data collection, keep **Google signals off**. In Data retention, choose the shortest period that meets your needs (2 months is GA4's minimum).
3. **Have the lawyer approve, then publish, the updated Cookie and Privacy Policies** (drafts are in `docs/legal-review/`). The live Cookie Policy currently says no analytics is used, so enabling GA4 before updating it would make that statement false.
4. Add the ID, then run `npm run build` and `npm run deploy`.

## How it works (`src/lib/analytics.js`, `src/components/layout/CookieConsent.jsx`)

1. **First visit:** the banner appears after the page loads. It offers **Reject analytics / Customize / Accept analytics**, with equal visual weight.
2. **Default state:** analytics consent is denied. `gtag.js` is not requested. No `_ga` cookies are set and no `dataLayer` entries exist.
3. **Accept:**
   - Google's required `consent default` (everything denied) is declared.
   - Then `consent update { analytics_storage: "granted" }`. Advertising storage, ad user data and ad personalization stay **denied** permanently.
   - `gtag.js` is injected once, configured with `send_page_view: false`, `allow_google_signals: false` and `allow_ad_personalization_signals: false`.
   - A page view is sent for the current page.
4. **Reject or no interaction:** nothing loads. The choice is stored as `md-consent` in localStorage (a strictly necessary record of the choice, kept on the device; no cookie).
5. **Withdraw:**
   - Footer → **Cookie settings** opens the preferences dialog. Reject, or switch Analytics off and Save.
   - This sends `consent update { analytics_storage: "denied" }`, sets `window['ga-disable-<ID>'] = true` and deletes first-party `_ga` / `_ga_*` cookies.
   - All further tracking calls are dropped.
6. **Re-prompting:** bump `CONSENT_VERSION` in `analytics.js` if the cookie notice changes materially. Visitors are then asked again.

## Events

| Event | When | Parameters (the only ones ever sent) |
|---|---|---|
| `page_view` | Each route change, de-duplicated | `page_path` (query string and fragment removed), `page_location`, `page_title` |
| `supplier_form_start` / `supplier_form_submit` | Sell, Evaluation or Data-partner form: first focus / successful submission | `form_type`, `page_path` |
| `buyer_form_start` / `buyer_form_submit` | AI-developer (buyer) form | `form_type`, `page_path` |
| `contact_form_start` / `contact_form_submit` | Contact form | `form_type`, `page_path` |
| `contact_click` | Click on a link to `/contact` or a `tel:` link | `link_location` (the current page path) |
| `email_click` | Click on any `mailto:` link | `link_location` (the email address is **not** sent) |

**Personal data is never sent:**

- Parameters pass through a whitelist (`form_type`, `link_location`, `page_path`, `page_location`, `page_title`). Anything else is discarded.
- URLs are stripped of query strings and fragments.
- Form values never reach the tracking functions: the submit event receives only the form `kind`.

Suggested GA4 setup after launch: mark `supplier_form_submit` and `buyer_form_submit` as **key events**.

## Content-Security-Policy change (`public/_headers`)

These Google tag hosts were added:

| Directive | Added |
|---|---|
| `script-src` | `https://www.googletagmanager.com` |
| `connect-src` | `https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com` |
| `img-src` | `https://*.google-analytics.com https://*.googletagmanager.com` |

No inline script and no `unsafe-eval` were added. These hosts are contacted only after consent.

## What is not included

- Google Ads, remarketing, Google signals, advertising pixels and Tag Manager containers.
- **Advanced Consent Mode** (cookieless pings before consent). It was not used, as instructed. Enabling it would need founder and privacy-counsel approval.

## Files

- **New:** `src/lib/analytics.js`, `src/components/layout/CookieConsent.jsx`, `tests/analytics.test.js`
- **Changed:**
  - `src/components/layout/Layout.jsx`: mounts the consent component
  - `src/components/layout/Footer.jsx`: "Cookie settings" link, shown only when GA4 is configured
  - `src/hooks/useSubmission.js`: submit event
  - The five form files: `data-form` attribute
  - `public/_headers`: CSP
  - `.env.example`: documentation
