import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  additiveConsentColumns, canonicalSchema, compareSchema, prospectDeclarations, readSchemaCapture,
} from "../scripts/compare-d1-schema-0005-0006.mjs";

const providerIndex = "idx_transactional_email_events_provider";
const gateNames = ["trg_prospect_eligible_gate_insert", "trg_prospect_eligible_gate_update"];
const timestampPrefix = "[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9][T ]";
const policyCondition = `coalesce(length(trim(NEW.consent_evidence_ref,
     char(9,10,11,12,13,32,160,5760,8192,8193,8194,8195,8196,8197,8198,8199,8200,8201,8202,8232,8233,8239,8287,12288,65279))), 0) = 0
     OR substr(NEW.consent_verified_at, 1, 11) NOT GLOB '${timestampPrefix}'
     OR julianday(NEW.consent_verified_at) IS NULL
     OR julianday(NEW.consent_verified_at) > julianday('now')
     OR substr(NEW.founder_authorized_at, 1, 11) NOT GLOB '${timestampPrefix}'
     OR julianday(NEW.founder_authorized_at) IS NULL
     OR julianday(NEW.founder_authorized_at) > julianday('now')`;
const policyTriggers = ["INSERT", "UPDATE"].map((event) => {
  const name = "trg_prospect_release_consent_" + event.toLowerCase();
  return { type: "trigger", name, tbl_name: "prospect_queue", sql: `CREATE TRIGGER ${name}
BEFORE ${event} ON prospect_queue
WHEN NEW.qualification_status = 'ELIGIBLE'
BEGIN
  SELECT RAISE(ABORT, 'eligible_gate_missing_consent_or_authorization_time')
  WHERE ${policyCondition};
END` };
});

function legacyGate(row) {
  return { ...row, sql: row.sql.replace("BEFORE UPDATE ON", "BEFORE UPDATE OF qualification_status ON")
    .replace("NOT IN ('published_verified','authorized_verified')", "<> 'published_verified'")
    .replace(" OR NEW.founder_authorized_at IS NULL", "") };
}

export function planGovernanceRepair(actual) {
  const canonical = canonicalSchema();
  const target = [...canonical, ...policyTriggers];
  const original = canonical.find(({ name }) => name === "prospect_queue");
  const current = actual.find(({ name, type }) => name === "prospect_queue" && type === "table");
  if (!current) throw new Error("Missing prospect_queue. This repair requires the recorded 0006 baseline.");
  const columns = prospectDeclarations(current.sql).map(([name]) => name);
  const absent = additiveConsentColumns.filter((name) => !columns.includes(name));
  const knownTable = { ...original, sql: absent.reduce((sql, name) =>
    sql.replace(new RegExp(`^[ \\t]*${name}[ \\t]+TEXT,\\r?\\n`, "m"), ""), original.sql) };
  const drift = compareSchema(target, actual);
  const knownMissing = [providerIndex, ...gateNames, ...policyTriggers.map(({ name }) => name)];
  const unexpected = drift.missing.filter(({ name }) => !knownMissing.includes(name));
  unexpected.push(...drift.extra);
  for (const { expected, actual: deployed } of drift.different) {
    const reference = expected.name === "prospect_queue" ? knownTable :
      gateNames.includes(expected.name) ? legacyGate(expected) : null;
    if (!reference || compareSchema([reference], [deployed]).different.length) unexpected.push(expected);
  }
  if (unexpected.length) {
    throw new Error("Unexpected schema drift. Review: " + unexpected.map(({ name }) => name).join(", "));
  }

  const statements = absent.map((name) => `ALTER TABLE prospect_queue ADD COLUMN ${name} TEXT`);
  if (drift.missing.some(({ name }) => name === providerIndex)) {
    statements.push(readFileSync(new URL("./0006_transactional_email_events_provider_index.sql", import.meta.url),
      "utf8").replace(/^--.*\r?\n/gm, "").trim().replace(/;$/, ""));
  }
  for (const gate of target.filter(({ name }) => gateNames.includes(name))) {
    if (drift.different.some(({ expected }) => expected.name === gate.name)) statements.push(`DROP TRIGGER ${gate.name}`);
    else if (!drift.missing.some(({ name }) => name === gate.name)) continue;
    statements.push(gate.sql);
  }
  for (const gate of policyTriggers) {
    if (drift.missing.some(({ name }) => name === gate.name)) statements.push(gate.sql);
  }

  const insert = canonical.find(({ name }) => name === gateNames[0]);
  const canonicalCondition = insert.sql.split("\n").map((line) => line.trim()).join(" ")
    .split("WHERE ")[1].replace(/;\s*END$/, "");
  const reviewCondition = absent.length ? "1 = 1" :
    `(${canonicalCondition} OR ${policyCondition})`.replaceAll("NEW.", "p.");
  return {
    canonicalObjects: canonical.length, supplementalTriggers: policyTriggers.map(({ name }) => name),
    statements, reviewSql: `SELECT p.prospect_id FROM prospect_queue p WHERE p.qualification_status = 'ELIGIBLE' AND ${reviewCondition} ORDER BY p.prospect_id`,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw new Error("Usage: node repairs/plan-governance-schema-repair.mjs <schema.json>");
  console.log(JSON.stringify(planGovernanceRepair(readSchemaCapture(process.argv[2])), null, 2));
}
