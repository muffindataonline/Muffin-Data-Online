import { readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

const migrations = new URL("../migrations/", import.meta.url);
export const schemaQuery = readFileSync(new URL("d1-schema-0005-0006.sql", import.meta.url), "utf8");

function sqlTokens(sql) {
  // Ignore layout, comments and unquoted word casing. Preserve quoted values.
  const tokens = sql?.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|\x60[^\x60]*\x60|\[[^\]]*\]|--[^\r\n]*|\/\*[\s\S]*?\*\/|[\w$]+|[^\s]/g);
  return tokens?.filter((token) => !token.startsWith("--") && !token.startsWith("/*"))
    .map((token) => /^\w/.test(token) ? token.toLowerCase() : token) ?? null;
}

export const additiveConsentColumns = ["consent_evidence_ref", "consent_verified_at"];

export function prospectDeclarations(sql) {
  const tokens = sqlTokens(sql);
  if (tokens?.slice(0, 4).join(" ") !== "create table prospect_queue (" || tokens.at(-1) !== ")") {
    throw new Error("Unexpected prospect_queue definition");
  }
  const declarations = [[]];
  let nesting = 0;
  for (const token of tokens.slice(4, -1)) {
    if (token === "(") nesting++;
    if (token === ")") nesting--;
    if (token === "," && nesting === 0) declarations.push([]);
    else declarations.at(-1).push(token);
  }
  return declarations;
}

function comparableTokens(row) {
  if (row.type !== "table" || row.name !== "prospect_queue") return sqlTokens(row.sql);
  const declarations = prospectDeclarations(row.sql);
  // ALTER TABLE appends these two nullable columns. Preserve all other declaration order
  // and compare the full definitions of the appended columns, including any constraints.
  return [
    ...declarations.filter(([name]) => !additiveConsentColumns.includes(name)),
    ...additiveConsentColumns.flatMap((name) => declarations.filter(([column]) => column === name)),
  ];
}

export function readSchemaCapture(path) {
  const capture = JSON.parse(readFileSync(path, "utf8"));
  const rows = Array.isArray(capture) && capture.length === 1 && Array.isArray(capture[0].results)
    ? capture[0].results : (capture.results ?? capture);
  if (!Array.isArray(rows)) throw new Error("Expected a row array or Wrangler JSON for the single schema query");
  return rows;
}

export function canonicalSchema(includeLater = false) {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of readdirSync(migrations).filter((name) => (includeLater ? /^\d+_.+\.sql$/ : /^000[1-6]_.*\.sql$/).test(name)).sort()) {
      db.exec(readFileSync(new URL(file, migrations), "utf8"));
    }
    return db.prepare(schemaQuery).all().map((row) => ({ ...row }));
  } finally {
    db.close();
  }
}

export function compareSchema(expected, actual) {
  const key = ({ type, name }) => `${type}:${name}`;
  const canonical = new Map(expected.map((row) => [key(row), row]));
  const live = new Map(actual.map((row) => [key(row), row]));
  if (actual.length !== live.size || actual.length === 0 || actual.some((row) =>
    !["table", "index", "trigger"].includes(row.type) || typeof row.name !== "string" ||
    typeof row.tbl_name !== "string" || (row.sql !== null && typeof row.sql !== "string"))) {
    throw new Error("Expected a nonempty sqlite_schema result with unique objects");
  }
  return {
    missing: expected.filter((row) => !live.has(key(row))),
    extra: actual.filter((row) => !canonical.has(key(row))),
    different: expected.flatMap((row) => {
      const deployed = live.get(key(row));
      if (!deployed || (row.tbl_name === deployed.tbl_name &&
        JSON.stringify(comparableTokens(row)) === JSON.stringify(comparableTokens(deployed)))) return [];
      return [{ expected: row, actual: deployed }];
    }),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw new Error("Usage: node scripts/compare-d1-schema-0005-0006.mjs <schema.json>");
  const comparison = compareSchema(canonicalSchema(), readSchemaCapture(process.argv[2]));
  console.log(JSON.stringify(comparison, null, 2));
  if (Object.values(comparison).some((items) => items.length)) process.exitCode = 1;
}
