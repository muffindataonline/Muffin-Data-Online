import { CALCULATOR_CONFIG as C } from "@/config/calculator.config";

export const clamp = (n, min, max) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;

/** Effective years after diminishing returns. */
export function effectiveYears(years) {
  const y = clamp(Math.round(years), C.years.min, C.years.max);
  const full = Math.min(y, C.fullValueYears);
  const tail = Math.max(0, y - C.fullValueYears) * C.tailYearWeight;
  return full + tail;
}

/** Round to a "clean" number so estimates don't look falsely precise. */
export function roundNice(n) {
  if (n <= 0) return 0;
  const step = n >= 1_000_000 ? 50_000 : n >= 100_000 ? 10_000 : 1_000;
  return Math.round(n / step) * step;
}

/**
 * Core valuation.
 *   weightedHeadcount = desk + nonDesk × nonDeskWeight
 *   central            = weightedHeadcount × industryRate × effectiveYears × regionMultiplier
 *   range              = [central × rangeLow, central × rangeHigh], clamped to [floor, ceiling]
 *   refresh (24 mo)    = weightedHeadcount × industryRate × 1 yr × regionMultiplier
 *                        × refreshDiscount × refreshYears  (± same range)
 */
export function estimate(input) {
  const industry = C.industries.find((i) => i.id === input.industry) ?? C.industries[2];
  const region = C.regions.find((r) => r.id === input.region) ?? C.regions[0];
  const desk = clamp(Math.round(input.deskEmployees), C.employees.min, C.employees.max);
  const nonDesk = clamp(Math.round(input.nonDeskEmployees), C.employees.min, C.employees.max);

  const weighted = desk + nonDesk * C.nonDeskWeight;
  const belowThreshold = desk < industry.minEmployees;

  if (weighted <= 0) {
    return { empty: true, low: 0, high: 0, highCapped: false, aboveCeiling: false, belowFloor: false, refreshLow: 0, refreshHigh: 0, belowThreshold: true, minEmployees: industry.minEmployees, central: 0 };
  }

  const annual = weighted * industry.ratePerDeskEmployeeYear * region.multiplier;
  const central = annual * effectiveYears(input.years);

  const rawHigh = central * C.rangeHigh;
  const high = roundNice(clamp(rawHigh, C.floor, C.ceiling));
  const low = roundNice(clamp(central * C.rangeLow, C.floor, C.ceiling));

  const refreshCentral = annual * C.refreshDiscount * C.refreshYears;
  const refreshLow = roundNice(refreshCentral * C.rangeLow);
  const refreshHigh = roundNice(refreshCentral * C.rangeHigh);

  return {
    empty: false,
    low: Math.min(low, high),
    high,
    highCapped: rawHigh >= C.ceiling,
    aboveCeiling: central * C.rangeLow >= C.ceiling,
    belowFloor: rawHigh < C.floor,
    refreshLow,
    refreshHigh,
    belowThreshold,
    minEmployees: industry.minEmployees,
    central: Math.round(central),
  };
}
