# Data Valuation Calculator — Methodology

**File locations**
- Configuration (all numbers): `src/config/calculator.config.js`
- Logic: `src/lib/calculator.js`
- UI: `src/components/calculator/`
- Tests: `tests/calculator.test.js` (`npm test`)

## 1. Provenance — read this first

The reference calculator (data.mode.inc/calculator) **does not publish its formula or coefficients**. Its public page only discloses:

| Disclosed publicly | Used here |
|---|---|
| Inputs: industry (Legal / Medical, accounting & finance / Other), desk employees, non-desk employees, years of operational data, team location (USA / Canada-UK-Australia / EU / Other) | Same five inputs |
| Employee range 0 → "5,000+" | Same |
| Headline range 100K – 5M | Display floor ₹1,00,000, ceiling ₹50,00,000+ (same numbers, ₹ symbol, **no FX conversion**) |
| Minimum headcounts: Legal 6+, Medical/accounting/finance 10+, others 30+ | Used for the "below typical threshold" notice (indicative only) |
| "Indicative only; subject to full review" | Same principle in the disclaimer |

Everything else — rates, multipliers, weights — is an **independent, transparent Muffin Data approximation**. It is not Mode's algorithm and must never be described as such. The "Other" region is labelled "India & other regions" because India is the primary market.

## 2. Formula

```
weightedHeadcount = deskEmployees + nonDeskEmployees × nonDeskWeight
effectiveYears    = min(years, 10) + max(0, years − 10) × 0.5
central           = weightedHeadcount × industryRate × effectiveYears × regionMultiplier

low  = round(clamp(central × 0.6, floor, ceiling))
high = round(clamp(central × 1.4, floor, ceiling))

refresh24 = weightedHeadcount × industryRate × 1 year × regionMultiplier × 0.5 (discount) × 2 (years)
            shown as [×0.6, ×1.4]
```

| Parameter | Default |
|---|---|
| Industry rate (₹ per desk employee per year) | Legal 1,500 · Medical/accounting/finance 1,000 · Other 500 |
| Region multiplier | USA 1.0 · Canada/UK/Australia 0.85 · EU 0.65 · India & other 0.6 |
| Non-desk weight | 0.15 |
| Full-value years / tail weight | 10 / 0.5 |
| Range | 0.6× – 1.4× |
| Floor / ceiling | ₹1,00,000 / ₹50,00,000 |
| Refresh | 2 years at 50% |

Rounding: to ₹1,000 (<₹1L), ₹10,000 (<₹10L), ₹50,000 (≥₹10L).

Special displays: whole range below floor → "Under ₹1,00,000"; whole range above ceiling → "₹50,00,000+"; high end capped → "₹X – ₹50,00,000+"; zero headcount → "—".

## 3. Worked example

Legal · 20 desk · 0 non-desk · 5 years · USA → 20 × 1,500 × 5 × 1.0 = 1,50,000 central → ₹1,00,000 – ₹2,10,000 (low floored), refresh ₹18,000 – ₹42,000.

## 4. Updating the model

Edit only `src/config/calculator.config.js`, then run `npm test` and `npm run deploy`. Update the worked example in `tests/calculator.test.js` if you change rates. Once you have real buyer pricing, calibrate rates so that typical accepted offers fall inside the displayed range.

## 5. Currency

All values are shown with ₹ and Indian digit grouping (`Intl.NumberFormat("en-IN")`), e.g. ₹1,00,000 · ₹10,00,000 · ₹1,00,00,000. No exchange-rate conversion is applied.
