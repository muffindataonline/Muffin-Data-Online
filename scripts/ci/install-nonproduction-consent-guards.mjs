import { readFileSync, readdirSync } from 'node:fs';
import { unstable_readConfig } from 'wrangler';
import { planGovernanceRepair } from '../../repairs/plan-governance-schema-repair.mjs';

const targets = {
  development: ['wrangler.dev.jsonc', 'muffin-data-db-dev', '2807f35d-243a-4e3d-b32f-c879310dbd8b'],
  staging: ['wrangler.staging.jsonc', 'muffin-data-db-staging', 'ebf9714c-3ebc-4807-96fb-35c7fbf13ce7'],
};
const consentGuards = /^CREATE TRIGGER trg_prospect_release_consent_(?:insert|update)\b/;
const hostingerTriggers = new Map([
  ['hostinger_pin_dispatch_recipient', '0007_hostinger_mail_intake.sql'],
  ['hostinger_reply_holds_cold_reservations', '0008_hostinger_thread_replies.sql'],
]);

try {
  const [environment] = process.argv.slice(2);
  if (!Object.hasOwn(targets, environment)) throw new Error('Only development and staging are supported.');
  const [configPath, expectedName, expectedId] = targets[environment];
  const config = unstable_readConfig({ config: configPath }, { hideWarnings: true });
  const db = config.d1_databases?.find(({ binding }) => binding === 'DB');
  if (db?.database_id !== expectedId || db.database_name !== expectedName || config.vars?.APP_ENV !== environment ||
      config.vars.OUTREACH_GOVERNANCE_ENABLED !== 'false' || config.vars.OUTREACH_SENDING_ENABLED !== 'false') {
    throw new Error('The configured database, environment, or disabled flags did not match the approved target.');
  }

  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!/^[a-f\d]{32}$/.test(account ?? '') || !token) throw new Error('Cloudflare deployment authentication is missing.');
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
    const [result] = await request('/query', { sql });
    if (!result?.success || result.meta?.changes !== 0 || result.meta?.rows_written !== 0) {
      throw new Error('Cloudflare D1 did not confirm a successful read with zero changes.');
    }
    return result.results;
  }

  const identity = await request('');
  if (identity?.uuid !== expectedId || identity.name !== expectedName) {
    throw new Error('Cloudflare did not confirm the nonproduction database identity.');
  }
  const directory = new URL('../../migrations/', import.meta.url);
  const declared = readdirSync(directory).filter((name) => /^\d+_.+\.sql$/.test(name)).sort();
  const applied = (await read('SELECT name FROM d1_migrations ORDER BY id')).map(({ name }) => name);
  if (applied.length < 6 || applied.some((name, index) => name !== declared[index])) {
    throw new Error('Expected the recorded 0001–0006 baseline or a later exact migration prefix.');
  }
  const schemaQuery = readFileSync(new URL('../d1-schema-0005-0006.sql', import.meta.url), 'utf8');
  async function plan() {
    const rows = await read(schemaQuery);
    return planGovernanceRepair(rows.filter(({ name }) => !applied.includes(hostingerTriggers.get(name))));
  }

  const before = await plan();
  if (before.statements.some((sql) => !consentGuards.test(sql))) {
    throw new Error('The nonproduction database needs additional schema repair. Only the two consent guards can be installed by CI.');
  }
  if (applied.length > 6 && before.statements.length) {
    throw new Error('A later migration was applied before the consent guards. Manual schema review is required.');
  }
  const [review] = await read(`SELECT count(*) AS violations FROM (${before.reviewSql})`);
  if (review?.violations !== 0) throw new Error('Existing eligible prospects need private consent or authorization review.');
  if (before.statements.length) {
    const batch = before.statements.map((sql) => ({ sql }));
    const result = await request('/query', { batch });
    if (result.length !== batch.length || result.some(({ success }) => !success)) {
      throw new Error('Cloudflare did not confirm the consent-guard batch.');
    }
  }
  const after = await plan();
  if (after.canonicalObjects !== 42 || after.supplementalTriggers.length !== 2 || after.statements.length) {
    throw new Error('The consent guards or canonical schema did not verify after installation.');
  }
  console.log(`${environment}: installed ${before.statements.length} missing consent guard(s). Verified all 42 canonical objects and both consent guards before migrations.`);
} catch (error) {
  console.error(`::error::Nonproduction consent guard check stopped: ${error.message}`);
  process.exitCode = 1;
}
