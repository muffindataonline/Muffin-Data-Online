# Calculator removal — final audit

## Live website (checked 25 Nov 2026)

- `/privacy-policy`: no "calculator", "valuation calculator" or "estimate" text. The only JavaScript mention is the generic no-JavaScript notice about forms.
- `/cookie-policy`: no calculator text.
- Navigation and footer: no calculator link in the current source.
- `/calculator` returns a 301 redirect to `/get-a-data-evaluation`. Kept deliberately so old links and bookmarks don't break; it provides no calculator.
- `/api/calculator` returns 410 Gone.

If you saw calculator wording on the live privacy page, it was most likely an older deployment or a cached copy. Hard-refresh, or test in a private window. The deploy below replaces everything.

## Repository search: every occurrence of "calculat" (case-insensitive)

| Location | Status | Action |
|---|---|---|
| `src/components/calculator/{ValuationCalculator,NumberSlider,Segmented}.jsx` | Dead (not imported) | Delete (in cleanup list) |
| `src/config/calculator.config.js`, `src/lib/calculator.js`, `src/lib/format.js` | Dead | Delete (in list) |
| `src/pages/CalculatorPage.jsx`, `GetAQuote.jsx`, `HowLicensingWorks.jsx`, `ReferACompany.jsx`, `DataWeLicense.jsx`, `ForAiLabs.jsx`, `Trust.jsx`, `legal/Disclaimer.jsx`, `partnership/*`, `trust/*` | Dead | Delete (in list) |
| `src/content/pages.json`, `src/content/licensing.js` | Dead | Delete (in list) |
| `tests/calculator.test.js` | Tests dead code | Delete (in list) |
| `docs/CALCULATOR_METHODOLOGY.md` | Old doc | Delete (in list) |
| `shared/redirects.js`, `worker/index.js` | Redirect and 410 for old URLs, with code comments | **Keep** (prevents 404s; no calculator) |
| `tests/site.test.js` | Tests that *enforce* removal | Keep |
| `scripts/remove-retired-files.mjs` | The cleanup itself | Keep |
| `docs/DELIVERY_REPORT.md`, `docs/SEO_*` reports | Historical records of the removal | Keep |

Live code (`src/` minus the cleanup list), the navigation, footer, policies, FAQs, metadata, structured data and sitemap contain **no** calculator references. This is verified by tests and by searching the full build output: 0 matches for "calculat" or "₹".

## Deletion status

- **Pending.** Your computer was disconnected from this session, so the files couldn't be deleted remotely.
- **Rehearsal on a copy:**
  - `node scripts/remove-retired-files.mjs` → "29 retired file(s) removed"
  - then `npm test` → **35/35 pass**
  - `npm run build` → 53 pages
  - `grep -ri calculat src` → 0 files
- **To finish, on your computer:**

```
cd C:\Users\nitin\Development\projects\muffin-data-react-js\muffin-data-js
npm run cleanup
npm test
```

The script aborts without deleting anything if any live file still imports a retired one.
