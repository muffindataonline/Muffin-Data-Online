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

export function canonicalSchema() {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of readdirSync(migrations).filter((name) => /^000[1-6]_.*\.sql$/.test(name)).sort()) {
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
        JSON.stringify(sqlTokens(row.sql)) === JSON.stringify(sqlTokens(deployed.sql)))) return [];
      return [{ expected: row, actual: deployed }];
    }),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw new Error("Usage: node scripts/compare-d1-schema-0005-0006.mjs <schema.json>");
  const capture = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const rows = Array.isArray(capture) && capture.length === 1 && Array.isArray(capture[0].results)
    ? capture[0].results : (capture.results ?? capture);
  if (!Array.isArray(rows)) throw new Error("Expected a row array or Wrangler JSON for the single schema query");
  const comparison = compareSchema(canonicalSchema(), rows);
  console.log(JSON.stringify(comparison, null, 2));
  if (Object.values(comparison).some((items) => items.length)) process.exitCode = 1;
}
