import { describe, it, expect } from "vitest";
import { estimate, effectiveYears } from "../src/lib/calculator";
import { formatINR } from "../src/lib/format";

const base = { industry: "legal", deskEmployees: 20, nonDeskEmployees: 0, years: 5, region: "usa" };

describe("calculator", () => {
  it("returns empty for zero headcount", () => {
    expect(estimate({ ...base, deskEmployees: 0 }).empty).toBe(true);
  });
  it("legal, 20 desk, 5 yrs, USA → central 1,500,000", () => {
    const r = estimate(base);
    expect(r.central).toBe(1500000);
    expect(r.low).toBe(1000000); // 900k floored to 1M
    expect(r.high).toBe(2100000);
  });
  it("caps at the ceiling and flags it", () => {
    const r = estimate({ ...base, deskEmployees: 5000, years: 25 });
    expect(r.high).toBe(50000000);
    expect(r.highCapped).toBe(true);
  });
  it("flags ranges entirely below the floor or above the ceiling", () => {
    expect(estimate({ ...base, industry: "other", deskEmployees: 8, region: "india_other" }).belowFloor).toBe(true);
    expect(estimate({ ...base, deskEmployees: 5000, years: 25 }).aboveCeiling).toBe(true);
    expect(estimate(base).belowFloor).toBe(false);
  });
  it("applies diminishing returns after 10 years", () => {
    expect(effectiveYears(10)).toBe(10);
    expect(effectiveYears(20)).toBe(15);
  });
  it("flags below-threshold firms", () => {
    expect(estimate({ ...base, industry: "other", deskEmployees: 12 }).belowThreshold).toBe(true);
    expect(estimate({ ...base, deskEmployees: 6 }).belowThreshold).toBe(false);
  });
  it("region multiplier lowers non-US values", () => {
    expect(estimate({ ...base, region: "eu" }).central).toBeLessThan(estimate(base).central);
  });
  it("clamps out-of-range inputs", () => {
    const r = estimate({ ...base, deskEmployees: 99999, nonDeskEmployees: -5, years: 999 });
    expect(r.empty).toBe(false);
    expect(r.high).toBeLessThanOrEqual(50000000);
  });
  it("formats Indian rupees without conversion", () => {
    expect(formatINR(100000)).toBe("₹1,00,000");
    expect(formatINR(5000000)).toBe("₹50,00,000");
    expect(formatINR(10000000)).toBe("₹1,00,00,000");
  });
});
