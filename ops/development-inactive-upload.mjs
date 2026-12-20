import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const m = JSON.parse(await readFile('ops/development-inactive-upload.json', 'utf8'));
const env = process.env;
const digest = value => createHash('sha256').update(value).digest('hex');
const account = 'ae15894c15258b20de48c9e9c524f21d';
const worker = 'muffin-data-dev';
const script = '/workers/scripts/' + worker;
const workerIds = '/workers/workers/' + m.workerId;
let phase = 'execution context';
let temporary;
try {
  assert.equal(env.GITHUB_REPOSITORY, 'muffindataonline/Muffin-Data-Online');
  assert.equal(env.GITHUB_REF, 'refs/heads/develop');
  assert.equal(env.GITHUB_EVENT_NAME, 'workflow_dispatch');
  assert.equal(env.GITHUB_RUN_ATTEMPT, '1');
  assert.equal(m.account, account);
  assert.equal(m.worker, worker);
  assert.equal(env.CLOUDFLARE_ACCOUNT_ID, account);
  assert.ok(env.CLOUDFLARE_API_TOKEN);
  assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json', 'utf8')).version, '4.166.0');
  assert.deepEqual(m.versions.map(v => v.role), ['guarded-bootstrap', 'configuration-recovery-only']);
  assert.equal(new Set(m.versions.map(v => v.tag)).size, 2);
  assert.ok(m.versions.every(v => /^guarded-[a-z0-9-]+$/.test(v.tag)));

  async function get(path, params) {
    const url = new URL('https://api.cloudflare.com/client/v4/accounts/' + account + path);
    if (params) url.search = new URLSearchParams(params).toString();
    const response = await fetch(url, {
      redirect: 'error', signal: AbortSignal.timeout(20_000),
      headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN },
    });
    assert.ok(response.ok);
    const body = await response.json();
    assert.equal(body.success, true);
    return body.result;
  }
  async function baseline() {
    const [d, sub, schedules] = await Promise.all([
      get(script + '/deployments'), get(script + '/subdomain'), get(script + '/schedules'),
    ]);
    assert.deepEqual(d.deployments[0].versions, [{ version_id: m.baseline, percentage: 100 }]);
    assert.equal(sub.enabled, false);
    assert.equal(sub.previews_enabled, false);
    assert.deepEqual(schedules.schedules, []);
    return d.deployments[0].id;
  }
  phase = 'artifact and baseline';
  const bytes = await readFile('.release/worker/index.js');
  assert.equal(digest(bytes), m.workerSha256);
  const activeDeployment = await baseline();
  const initialVersions = (await get(script + '/versions', { per_page: '10' })).items;
  assert.equal(Math.max(...initialVersions.map(v => v.number)), initialVersions.find(v => v.id === m.latestBeforeUpload)?.number);

  phase = 'Access and nonce identity';
  const [founder, probe, childPolicies, token, namespaces, identity] = await Promise.all([
    get('/access/apps/' + m.founderApp), get('/access/apps/' + m.probeApp),
    get('/access/apps/' + m.probeApp + '/policies'),
    get('/access/service_tokens/' + m.token),
    get('/workers/durable_objects/namespaces'),
    get(workerIds),
  ]);
  assert.equal(identity.id, m.workerId);
  assert.equal(identity.name, worker);
  assert.equal(probe.domain, m.parked);
  assert.equal(childPolicies.length, 1);
  assert.equal(childPolicies[0].decision, 'allow');
  assert.deepEqual(childPolicies[0].include, [{ email: { email: env.EXPECTED_ACCESS_EMAIL } }]);
  assert.equal(token.id, m.token);
  assert.equal(token.name, 'muffin-data-dev-probe');
  assert.equal(token.client_id, env.CF_ACCESS_CLIENT_ID);
  assert.ok(Date.parse(token.expires_at) > Date.now());
  const applications = await get('/access/apps');
  const attachedPolicies = (await Promise.all(applications.map(a => get('/access/apps/' + a.id + '/policies')))).flat();
  assert.ok(attachedPolicies.every(p => p.decision !== 'non_identity'));
  assert.equal(digest(founder.aud), m.founderPin);
  assert.equal(digest(probe.aud), m.probePin);
  assert.notEqual(m.founderPin, m.probePin);
  assert.equal(env.SHARED_FOUNDER_AUDIENCE_SHA256, m.founderPin);
  assert.equal(env.DEVELOPMENT_ACCESS_AUDIENCE_SHA256, m.probePin);
  assert.equal(env.EXPECTED_PROBE_AUD, probe.aud);
  assert.equal(env.PROBE_TARGET, 'development');
  assert.equal(env.EXPECTED_PROBE_OBJECT_ID, m.objectId);
  assert.match(env.NONPROD_PROBE_KEY, /^[a-f0-9]{64}$/);
  const nonce = namespaces.find(n => n.id === m.namespace);
  assert.equal(nonce?.script, 'muffin-data-probe-nonces-development');
  assert.equal(nonce?.class, 'ProbeNonces');
  assert.equal(nonce?.use_sqlite, true);

  const vars = {
    APP_ENV: 'development', OUTREACH_GOVERNANCE_ENABLED: 'false',
    OUTREACH_SENDING_ENABLED: 'false', HOSTINGER_INBOUND_ENABLED: 'false',
    RESEND_DELIVERY_TRACKING_ENABLED: 'false', ALLOWED_ORIGINS: 'https://dev.muffindata.online',
    MAIL_FROM: 'Muffin Data <noreply@muffindata.online>', MAIL_TO: 'hello@muffindata.online',
    NONPROD_ACCESS_ISSUER: m.issuer, NONPROD_ACCESS_AUDIENCE: founder.aud,
    NONPROD_ACCESS_EMAILS: env.EXPECTED_ACCESS_EMAIL, NONPROD_PROBE_CLIENT_ID: token.client_id,
    NONPROD_PROBE_AUDIENCE: probe.aud, NONPROD_PROBE_OBJECT_ID: m.objectId,
  };
  const config = {
    account_id: account, name: worker, compatibility_date: '2025-09-01',
    compatibility_flags: ['nodejs_compat'],
    workers_dev: false, preview_urls: false, observability: { enabled: true },
    assets: { directory: resolve('dist'), binding: 'ASSETS', run_worker_first: true,
      not_found_handling: '404-page', html_handling: 'drop-trailing-slash' },
    d1_databases: [{ binding: 'DB', database_name: 'muffin-data-db-dev', database_id: m.database }],
    durable_objects: { bindings: [{ name: 'PROBE_NONCES', class_name: 'ProbeNonces',
      script_name: nonce.script }] }, vars,
  };
  temporary = await mkdtemp(join(tmpdir(), 'muffin-version-only-'));
  const configPath = join(temporary, 'wrangler.json');
  const secretPath = join(temporary, 'worker-secrets.json');
  await writeFile(configPath, JSON.stringify(config), { mode: 0o600 });
  await writeFile(secretPath, JSON.stringify({ NONPROD_PROBE_KEY: env.NONPROD_PROBE_KEY }), { mode: 0o600 });
  const ids = new Set(initialVersions.map(v => v.id));
  const allowedBindingNames = [...Object.keys(vars), 'ASSETS', 'DB', 'PROBE_NONCES', 'NONPROD_PROBE_KEY'].sort();
  const approvedBindings = JSON.parse(await readFile(m.bindingManifest.path, 'utf8'));
  assert.equal(approvedBindings.length, 18);
  assert.deepEqual(approvedBindings.map(b => b.name).sort(), allowedBindingNames);
  for (const b of approvedBindings) {
    if (b.type === 'plain_text' && Object.hasOwn(b, 'value')) assert.equal(vars[b.name], b.value);
  }
  for (const { role, tag } of m.versions) {
    phase = role + ' pre-upload';
    assert.equal(await baseline(), activeDeployment);
    const before = (await get(script + '/versions', { per_page: '10' })).items;
    const newest = Math.max(...before.map(v => v.number));
    assert.ok(ids.has(before.find(v => v.number === newest).id));
    phase = role + ' upload';
    const run = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'versions', 'upload',
      resolve('.release/worker/index.js'), '--no-bundle', '--tag', tag,
      '--config', configPath, '--secrets-file', secretPath], {
      env: { PATH: env.PATH, HOME: temporary, CLOUDFLARE_ACCOUNT_ID: account,
        CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN, WRANGLER_SEND_METRICS: 'false',
        WRANGLER_LOG_PATH: join(temporary, 'wrangler.log'), CI: 'true' },
      stdio: 'ignore', timeout: 180_000,
    });
    assert.equal(run.status, 0);
    phase = role + ' readback';
    assert.equal(await baseline(), activeDeployment);
    const after = (await get(script + '/versions', { per_page: '10' })).items.filter(v => v.number > newest);
    assert.equal(after.length, 1);
    const id = after[0].id;
    assert.ok(!ids.has(id));
    const v = await get(workerIds + '/versions/' + id, { include: 'modules' });
    assert.equal(v.id, id);
    assert.equal(v.compatibility_date, '2025-09-01');
    assert.deepEqual(v.compatibility_flags, ['nodejs_compat']);
    const module = v.modules.find(mod => mod.name === v.main_module);
    assert.equal(digest(Buffer.from(module.content_base64, 'base64')), m.workerSha256);
    const b = new Map(v.bindings.map(binding => [binding.name, binding]));
    assert.deepEqual([...b.keys()].sort(), allowedBindingNames);
    for (const [name, value] of Object.entries(vars)) {
      assert.equal(b.get(name).type, 'plain_text');
      assert.equal(b.get(name).text, value);
    }
    assert.equal(b.get('NONPROD_PROBE_KEY').type, 'secret_text');
    assert.equal(b.get('DB').type, 'd1');
    assert.equal(b.get('DB').id, m.database);
    assert.equal(b.get('PROBE_NONCES').type, 'durable_object_namespace');
    assert.equal(b.get('PROBE_NONCES').class_name, 'ProbeNonces');
    assert.equal(b.get('PROBE_NONCES').namespace_id, m.namespace);
    ids.add(id);
    console.log(role + ' inactive version ' + id);
  }
} catch {
  console.error('Stopped at ' + phase + '. Read back actual state before any retry.');
  process.exitCode = 1;
} finally {
  if (temporary) await rm(temporary, { recursive: true, force: true });
}
