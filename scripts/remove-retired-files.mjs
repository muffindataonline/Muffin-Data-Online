/**
 * One-off cleanup for the November 2026 relaunch: deletes files retired by the
 * redesign (valuation calculator, licensing-era pages and unused components).
 * Run once from the project root:  npm run cleanup
 * Safe to re-run — missing files are skipped. Empty folders are removed.
 * Safety check: aborts without deleting anything if any live (non-retired) source
 * file still imports one of the retired files.
 */
import { rmSync, existsSync, readdirSync, rmdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const RETIRED = [
  "docs/CALCULATOR_METHODOLOGY.md",
  "src/components/calculator/NumberSlider.jsx",
  "src/components/calculator/Segmented.jsx",
  "src/components/calculator/ValuationCalculator.jsx",
  "src/components/sections/DeidentifyDemo.jsx",
  "src/config/calculator.config.js",
  "src/config/seo.js",
  "src/content/evidence.json",
  "src/content/licensing.js",
  "src/content/pages.json",
  "src/lib/calculator.js",
  "src/lib/format.js",
  "src/pages/CalculatorPage.jsx",
  "src/pages/DataWeLicense.jsx",
  "src/pages/ForAiLabs.jsx",
  "src/pages/GetAQuote.jsx",
  "src/pages/HowLicensingWorks.jsx",
  "src/pages/ReferACompany.jsx",
  "src/pages/Trust.jsx",
  "src/pages/legal/Disclaimer.jsx",
  "src/pages/partnership/AcquiredDormant.jsx",
  "src/pages/partnership/ClosingCompanies.jsx",
  "src/pages/partnership/OperatingCompanies.jsx",
  "src/pages/partnership/PartnershipTemplate.jsx",
  "src/pages/trust/DataRightsIndia.jsx",
  "src/pages/trust/DeidentificationStandard.jsx",
  "src/pages/trust/LicenceTerms.jsx",
  "src/pages/trust/TrustDoc.jsx",
  "tests/calculator.test.js"
];

// ── Safety check: no live file may import a retired one ──
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const retiredAbs = new Set(RETIRED.map((f) => join(root, f)));
const live = ["src", "shared", "worker", "scripts", "tests"].flatMap((d) => (existsSync(join(root, d)) ? walk(join(root, d)) : []))
  .filter((f) => /\.(m?js|jsx)$/.test(f) && !retiredAbs.has(f));
const offenders = [];
for (const f of RETIRED) {
  const [, stem, ext] = f.split("/").pop().match(/^(.*?)(\.[^.]+)$/);
  const re = new RegExp(`(?:from\\s+|import\\()["'][^"']*/${stem}(\\.[a-z]+)?["']`, "g");
  for (const l of live) {
    if (l.endsWith("remove-retired-files.mjs")) continue;
    // An import without an extension, or with the retired file's own extension, counts as a use.
    if ([...readFileSync(l, "utf8").matchAll(re)].some((m) => !m[1] || m[1] === ext)) offenders.push(`${l.slice(root.length + 1)} imports ${f}`);
  }
}
if (offenders.length) {
  console.error("✗ Aborted — retired files are still imported by live code:\n  " + offenders.join("\n  "));
  process.exit(1);
}

let removed = 0;
for (const f of RETIRED) {
  const p = join(root, f);
  if (existsSync(p)) { rmSync(p); removed++; console.log("removed", f); }
}
for (const dir of ["src/components/calculator", "src/pages/partnership", "src/pages/trust", "src/components/illustrations"]) {
  const p = join(root, dir);
  if (existsSync(p) && readdirSync(p).length === 0) { rmdirSync(p); console.log("removed empty folder", dir); }
}
console.log(`✓ ${removed} retired file(s) removed`);
