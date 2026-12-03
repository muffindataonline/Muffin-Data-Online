# GA4 consent test results (25 Nov 2026)

## Setup

- **Tool:** headless Google Chrome driven by Puppeteer.
- **Builds tested:**
  - A GA build made with a **throwaway test ID** (`G-TESTONLY123`). It exists only in a temporary copy; it was never written to the project or committed.
  - The real build with **no ID**.
- **Network:** every request to `googletagmanager.com`, `google-analytics.com` and `analytics.google.com` was intercepted and logged, then answered with an empty stub. No real request reached Google.

## Results

| # | Scenario | Result | Evidence |
|---|---|---|---|
| 1 | New visitor, no choice | **Pass** | Banner shown; 0 Google requests; 0 `_ga` cookies; empty `dataLayer` |
| 5a | No choice + navigate to another page | **Pass** | Still 0 Google requests |
| 2 | Visitor rejects | **Pass** | Stored `{"v":1,"analytics":false,…}`; 0 Google requests; banner not shown on the next page |
| 3a | Visitor accepts | **Pass** | `gtag.js` requested exactly once; 1 tag element; consent calls `default` (all denied), then `update` (`analytics_storage: granted` only); 1 `page_view` |
| 3b | Permitted events | **Pass** | `page_view` for `/` and `/sell-your-data` (a repeated click on the same link did not double-count); `supplier_form_start` once with `{form_type:"sell", page_path:"/sell-your-data"}`; `email_click` with `{link_location:"/sell-your-data"}` only |
| 3c | No form data leakage | **Pass** | A name typed into the Sell form, the email address and `mailto:` were all absent from the entire `dataLayer` |
| 5b | Choice respected after reload | **Pass** | No banner on a new page load; 1 `page_view` for the new page |
| 4 | Withdraw via footer "Cookie settings" | **Pass** | Dialog opened; after Reject, 0 new events despite navigation and an email click; `ga-disable-<ID> = true`; test `_ga` / `_ga_*` cookies deleted; last consent call `analytics_storage: denied` |
| 6 | Mobile (390×844, touch) | **Pass** | Banner fully inside the viewport; Customize opens the dialog with focus inside; Esc closes it; Accept is stored |
| 7 | No Measurement ID | **Pass** | 4 pages visited; 0 Google requests; no banner; no "Cookie settings" link; 0 runtime errors |
| — | Runtime errors, GA build | **Pass** | None |

## Unit tests (`tests/analytics.test.js`, 9 tests, all pass)

- Analytics is off without an ID.
- No Measurement ID is hard-coded anywhere.
- `gtag.js` is injected from exactly one file.
- Event names are whitelisted.
- The parameter whitelist contains no personal fields.
- Every form is tagged and mapped.
- The submit event receives only the form kind.
- Consent defaults to denied and ads are never granted.
- The CSP allows only the Google tag hosts.

## Not tested here

- **Real collection in GA4** (DebugView / Realtime): needs the real Measurement ID and a deployed site.
  - **To verify after deploy:** open the site in a private window, accept analytics, then check GA4 → Admin → DebugView or Reports → Realtime.
  - **Then reject** via Cookie settings and confirm no further hits.
- **Live form submission events:** these need the deployed Worker and D1. The wiring is covered by unit tests.

**Screenshots:** mobile banner and preferences dialog (390 px) were captured during testing. The pages are unchanged in design.
