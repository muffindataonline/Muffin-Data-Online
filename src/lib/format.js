/** Indian number formatting with the ₹ symbol, e.g. 10000000 → ₹1,00,00,000 */
const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const formatINR = (n) => `₹${inr.format(Math.round(n))}`;
export const formatNumber = (n) => inr.format(Math.round(n));

/** Short form for compact UI: ₹1.2 Cr / ₹45 L / ₹80K */
export function formatINRShort(n) {
  if (n >= 1_00_00_000) return `₹${+(n / 1_00_00_000).toFixed(2)} Cr`;
  if (n >= 1_00_000) return `₹${+(n / 1_00_000).toFixed(1)} L`;
  if (n >= 1_000) return `₹${Math.round(n / 1_000)}K`;
  return formatINR(n);
}
