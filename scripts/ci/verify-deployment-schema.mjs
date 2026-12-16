import { readFileSync, readdirSync } from 'node:fs';
import { unstable_readConfig } from 'wrangler';
import { planGovernanceRepair } from '../../repairs/plan-governance-schema-repair.mjs';

import business from "../../shared/business-identity.json" with { type: "json" };

const targets = {
  production: ['wrangler.jsonc', 'muffin-data-db', 'c4f0c33e-e842-4a70-a354-9a54c9434484'],
  development: ['wrangler.dev.jsonc', 'muffin-data-db-dev', '2807f35d-243a-4e3d-b32f-c879310dbd8b'],
  staging: ['wrangler.staging.jsonc', 'muffin-data-db-staging', 'ebf9714c-3ebc-4807-96fb-35c7fbf13ce7'],
};
const hostingerTriggers = new Map([
  ['hostinger_pin_dispatch_recipient', '0007_hostinger_mail_intake.sql'],
  ['hostinger_reply_holds_cold_reservations', '0008_hostinger_thread_replies.sql'],
]);

import { pathToFileURL } from "node:url";
import { canonicalSchema, compareSchema } from "../compare-d1-schema-0005-0006.mjs";

export async function verifySchema(environment, read) {
  if (!Object.hasOwn(targets, environment)) throw Error("Unknown deployment target");
  const directory = new URL('../../migrations/', import.meta.url);
  const declared = readdirSync(directory).filter((name) => /^\d+_.+\.sql$/.test(name)).sort();
  const applied = (await read('SELECT name FROM d1_migrations ORDER BY id')).map(({ name }) => name);
  if (applied.length !== declared.length || applied.some((name, index) => name !== declared[index])) {
    throw new Error('Migration history must exactly match this release.');
  }
  if (environment !== "production") {
    const schemaQuery = readFileSync(new URL('../d1-schema-0005-0006.sql', import.meta.url), 'utf8');
    async function plan() {
      const rows = await read(schemaQuery);
      const required = row => hostingerTriggers.has(row.name);
      const changes = compareSchema(canonicalSchema(true).filter(required), rows.filter(required));
      if (Object.values(changes).some(list => list.length)) throw Error("Mail safety trigger drift");
      return planGovernanceRepair(rows.filter(row => !required(row)));
    }

    const before = await plan();
    if (before.statements.length) throw Error("Separate authorized schema repair required.");
    const [review] = await read(`SELECT count(*) AS violations FROM (${before.reviewSql})`);
    if (review?.violations !== 0) throw new Error('Existing eligible prospects need private consent or authorization review.');
    if (before.canonicalObjects !== 42 || before.supplementalTriggers.length !== 2) {
      throw new Error('The consent guards or canonical schema did not verify during preflight.');
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) try {
  const [environment] = process.argv.slice(2);
  if (!Object.hasOwn(targets, environment)) throw new Error('Unknown deployment target.');
  const [configPath, expectedName, expectedId] = targets[environment];
  const config = unstable_readConfig({ config: configPath }, { hideWarnings: true });
  const db = config.d1_databases?.find(({ binding }) => binding === 'DB');
  if (config.d1_databases?.length !== (environment === 'production' ? 2 : 1) ||
      config.d1_databases.some(b => b.database_id !== expectedId || b.database_name !== expectedName) || db?.database_id !== expectedId || db.database_name !== expectedName || config.vars?.APP_ENV !== environment ||
      config.vars.OUTREACH_GOVERNANCE_ENABLED !== 'false' || config.vars.OUTREACH_SENDING_ENABLED !== 'false') {
    throw new Error('The configured database, environment, or disabled flags did not match the approved target.');
  }

  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (account !== business.cloudflareAccountId || !token) throw new Error('Cloudflare deployment authentication is missing.');
  const database = `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${expectedId}`;

  async function request(path, body) {
    const response = await fetch(database + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Cloudflare D1 request failed with HTTP ${response.status}.`);
    const result = await response.json();
    if (!result.success) throw new Error('Cloudflare D1 did not confirm success.');
    return result.result;
  }

  async function read(sql) {
    if (!/^SELECT\s/i.test(sql.trim()) || sql.trim().replace(/;$/, '').includes(';')) throw Error('Expected one SELECT');
    const [result] = await request('/query', { sql });
    if (!result?.success || result.meta?.changes !== 0 || result.meta?.rows_written !== 0) {
      throw new Error('Cloudflare D1 did not confirm a successful read with zero changes.');
    }
    return result.results;
  }

  const identity = await request('');
  if (identity?.uuid !== expectedId || identity.name !== expectedName) {
    throw new Error('Cloudflare did not confirm the database identity.');
  }
  await verifySchema(environment, read);
  console.log("Read-only deployment prerequisites passed.");
} catch (error) {
  console.error(`::error::Deployment read-only schema check failed`);
  process.exitCode = 1;
}
