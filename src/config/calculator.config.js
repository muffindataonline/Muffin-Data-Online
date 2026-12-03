/**
 * ============================================================================
 *  MUFFIN DATA — DATA VALUATION CALCULATOR CONFIGURATION
 * ============================================================================
 *
 *  IMPORTANT — PROVENANCE OF THESE NUMBERS
 *  ---------------------------------------
 *  The reference calculator (data.mode.inc/calculator) does NOT publish its
 *  formula or coefficients. Its public page only discloses:
 *    • the inputs (industry, desk employees, non-desk employees, years of
 *      operational data, team location),
 *    • the employee range (0 → "5,000+"),
 *    • the headline range of 100K – 5M (in USD on that site),
 *    • minimum headcount thresholds (Legal 6+, Medical/Accounting/Finance 10+,
 *      all others 30+).
 *
 *  Everything below that is not in that list is an INDEPENDENT, TRANSPARENT
 *  APPROXIMATION created for Muffin Data. It is NOT Mode's algorithm.
 *  Tune these values as your real buyer pricing becomes known — no other file
 *  needs to change. See docs/CALCULATOR_METHODOLOGY.md.
 *
 *  Currency: values are shown with the ₹ symbol using the SAME numeric scale
 *  as the reference (e.g. 100,000 → ₹1,00,000). No exchange-rate conversion.
 * ============================================================================
 */

export const CALCULATOR_CONFIG = {
  /** Input limits (mirrors the reference: 0 → 5,000+) */
  employees: { min: 0, max: 5000, step: 1, sliderStep: 5 },
  years: { min: 1, max: 25, default: 5 },

  industries: [
    {
      id: "legal",
      label: "Legal",
      description: "Law firms, legal departments, legal services",
      /** ₹ of licensable value per desk employee, per year of history */
      ratePerDeskEmployeeYear: 15000,
      /** Indicative minimum desk headcount (from the reference site) */
      minEmployees: 6,
    },
    {
      id: "regulated",
      label: "Medical, accounting & finance",
      description: "Clinics, healthcare providers, CA firms, financial services",
      ratePerDeskEmployeeYear: 10000,
      minEmployees: 10,
    },
    {
      id: "other",
      label: "Other",
      description: "Other established businesses and nonprofits",
      ratePerDeskEmployeeYear: 5000,
      minEmployees: 30,
    },
  ],

  regions: [
    { id: "usa", label: "USA", multiplier: 1.0 },
    { id: "anglo", label: "Canada / UK / Australia", multiplier: 0.85 },
    { id: "eu", label: "EU", multiplier: 0.65 },
    { id: "india_other", label: "India & other regions", multiplier: 0.6 },
  ],

  /** A non-desk employee generates less written/system data than a desk employee. */
  nonDeskWeight: 0.15,

  /**
   * Diminishing returns on very long histories: years up to `fullValueYears`
   * count fully, every year after that counts at `tailYearWeight`.
   */
  fullValueYears: 10,
  tailYearWeight: 0.5,

  /** Range around the central estimate shown to the user. */
  rangeLow: 0.6,
  rangeHigh: 1.4,

  /** Display floor / ceiling (10× the reference's 100K – 5M headline). */
  floor: 1_000_000,
  ceiling: 50_000_000,

  /**
   * 24-month refresh: after the initial licence, each new year of data can be
   * licensed again. Fresh data = 1 year of history, priced at `refreshDiscount`
   * of the historical rate, for `refreshYears` years.
   */
  refreshYears: 2,
  refreshDiscount: 0.5,

  disclaimer:
    "Indicative only. This is an independent Muffin Data estimate, not an offer. Final value depends on a full review of your systems, data ownership and rights, data quality and volume, and buyer demand.",
};
