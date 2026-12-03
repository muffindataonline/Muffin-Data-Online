# GA4 final verification

## Is GA4 present?

- **Live site:** no. There is no Google tag and no banner.
- **Source:** yes, implemented and **inactive** until a Measurement ID is supplied.
- **Your real Measurement ID:** not configured, and none was invented.

## Configuration

| | |
|---|---|
| Environment variable | **`VITE_GA_MEASUREMENT_ID`** |
| Where | `.env.production` in the project root (`VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX`), or a CI build variable. Build-time; rebuild and redeploy after setting it. |
| Order | Publish the reviewed Cookie and Privacy Policies **first**, then set the ID, then `npm run deploy`. |

Full details: `GA4_IMPLEMENTATION_GUIDE.md`.

## Requirement check

| Requirement | How | Evidence |
|---|---|---|
| Loads only after consent | `gtag.js` injected only in `applyConsent(true)` | Scenarios 1, 2, 5a: 0 Google requests |
| Basic Consent Mode, default denied | `consent default` with all four signals denied, before any update | Scenario 3a dataLayer |
| No requests before consent | No stub, no script, no cookie before Accept | Scenario 1 |
| Accept / Reject / Customize | Banner buttons, equal weight | Scenarios 1–3, 6 |
| Persistent settings control | Footer "Cookie settings" (only when GA4 is configured) | Scenario 4 |
| Withdrawal | consent update denied + `ga-disable` + `_ga` cookies deleted | Scenario 4 |
| No duplicate page views or events | `send_page_view:false`; path de-dup; single script | Scenarios 3a, 3b (repeat click not counted) |
| No form contents or PII | Parameter whitelist; submit event gets only the form kind | Scenario 3c; buyer test: typed "Confidential Buyer Corp" absent |

## Test runs (headless Chrome, re-run on the final code)

1. **No choice:** pass. Banner shown, 0 Google requests, 0 cookies, empty dataLayer.
2. **Reject:** pass. Stored `analytics:false`, 0 requests, banner gone on the next page.
3. **Accept:** pass.
   - `gtag.js` requested once.
   - Consent default denied, then analytics granted. Ads stay denied.
   - 1 `page_view`.
   - `supplier_form_start {form_type:"sell"}`.
   - `email_click {link_location}` with no email address.
4. **Withdraw:** pass. 0 events after withdrawal, `ga-disable` set, cookies removed.
5. **Navigate:** pass. No banner on the new page; 1 `page_view` per page.
6. **Mobile (390×844):** pass. Banner fits, dialog is focus-trapped, Esc closes it.
7. **Missing ID:** pass. 0 Google requests, no banner, no settings link, 0 errors.

**Extra:** the buyer form (`/ai-developers`) sent `buyer_form_start {form_type:"ai-developer"}`, the typed text wasn't present in analytics, and client validation flagged 8 empty required fields on submit.

**Not verifiable without your GA4 property:** real hits in GA4 DebugView or Realtime. Steps are in `GA4_IMPLEMENTATION_GUIDE.md`.
