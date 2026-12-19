// Guards the three Cloudflare environments against mix-ups. Run: npm run check:envs
// CI runs it before every deploy; with --env=<name> it also prints the target it is about to deploy.
// Exit code 1 on any problem.
import { unstable_readConfig } from "wrangler";
import identity from "../shared/business-identity.json" with { type: "json" };

const ENVS = {
  development: { config: "wrangler.dev.jsonc", worker: "muffin-data-dev", hosts: ["dev.muffindata.online"], appEnv: "development" },
  staging: { config: "wrangler.staging.jsonc", worker: "muffin-data-staging", hosts: ["staging.muffindata.online"], appEnv: "staging" },
  production: { config: "wrangler.jsonc", worker: "muffin-data", hosts: ["muffindata.online", "www.muffindata.online"], appEnv: "production" },
};
const PROD_HOSTS = ENVS.production.hosts;

const errors = [];
const read = (file, env) => {
  try { return unstable_readConfig({ config: file, env }, { hideWarnings: true }); } catch (e) { errors.push(`${file}: cannot be read (${e.message})`); return null; }
};
const hostOf = (r) => (typeof r === "string" ? r : r.pattern).replace(/^https?:\/\//, "").split("/")[0].replace(/\*$/, "");
const configs = Object.fromEntries(Object.entries(ENVS).map(([name, e]) => [name, read(e.config)]));
const prod = configs.production;
for (const binding of prod?.d1_databases ?? []) {
  if (["DB", "muffin_data_db"].includes(binding.binding) && binding.database_id !== identity.productionDatabaseId) {
    errors.push("ACCOUNT_MISMATCH production D1");
  }
}
const prodDbIds = new Set((prod?.d1_databases || []).map((d) => d.database_id));

for (const [name, e] of Object.entries(ENVS)) {
  const c = configs[name];
  if (!c) continue;
  const where = `${e.config} (${name})`;
  if (c.name !== e.worker) errors.push(`${where}: Worker name is "${c.name}", expected "${e.worker}"`);
  const entry = name === "development" ? "index.js" : "production.js";
  const main = c.main?.replaceAll("\\", "/");
  if (main !== `worker/${entry}` && !main?.endsWith(`/worker/${entry}`)) errors.push(`${where}: main must be worker/${entry}`);
  const a = c.assets || {};
  const pa = prod?.assets || {};
  if (!/(^|[\\/])dist$/.test(String(a.directory).replace(/[\\/]$/, ""))) errors.push(`${where}: assets.directory must be ./dist`);
  for (const k of ["binding", "not_found_handling", "html_handling", "run_worker_first"]) {
    if (a[k] !== pa[k]) errors.push(`${where}: assets.${k} (${a[k]}) differs from production (${pa[k]})`);
  }
  if (c.compatibility_date !== prod?.compatibility_date) errors.push(`${where}: compatibility_date differs from production`);
  if (JSON.stringify(c.compatibility_flags || []) !== JSON.stringify(prod?.compatibility_flags || [])) errors.push(`${where}: compatibility_flags differ from production`);
  if (!c.observability || c.observability.enabled !== true) errors.push(`${where}: observability must stay enabled`);
  const nonces = c.durable_objects?.bindings ?? [];
  if (name === "production" ? nonces.length !== 0 :
      nonces.length !== 1 || nonces[0].name !== "PROBE_NONCES" ||
      nonces[0].class_name !== "ProbeNonces" || nonces[0].environment ||
      nonces[0].script_name !== "muffin-data-probe-nonces-" + name) {
    errors.push(where + ": unverified nonce coordinator binding");
  }
  const vars = c.vars || {};
  if (vars.APP_ENV !== e.appEnv) errors.push(`${where}: expected APP_ENV ${e.appEnv}`);
  for (const toggle of ["OUTREACH_GOVERNANCE_ENABLED", "OUTREACH_SENDING_ENABLED", "RESEND_DELIVERY_TRACKING_ENABLED", "HOSTINGER_INBOUND_ENABLED"]) {
    if (vars[toggle] !== "false") errors.push(`${where}: ${toggle} must default to false`);
  }
  for (const key of ["RESEND_API_KEY", "RESEND_WEBHOOK_SECRET", "OUTREACH_TRANSPORT_KEY", "HOSTINGER_AGENTIC_MAIL_API_TOKEN",
    "HOSTINGER_MAILBOX_RESOURCE_ID", "HOSTINGER_WEBHOOK_SECRET", "HUBSPOT_INBOX_READ_TOKEN", "PRIVATE_DISPATCH_KEY",
    "PRIVATE_DISPATCH_TEST_RECIPIENT",
    "INTERNAL_TOKEN_EMAIL_DESK", "INTERNAL_TOKEN_COMMERCIAL_DESK", "INTERNAL_TOKEN_EXEC_REPORT", "INTERNAL_TOKEN_OUTREACH_OPERATOR"]) {
    if (Object.hasOwn(vars, key)) errors.push(`${where}: ${key} must be a Worker secret`);
  }
  for (const key of ["HOSTINGER_AGENTIC_MAIL_API_TOKEN", "HOSTINGER_MAILBOX_RESOURCE_ID", "HOSTINGER_SMTP_APP_PASSWORD"]) {
    if (c.secrets?.required?.includes(key)) errors.push(`${where}: ${key} is restricted to the private adapter`);
  }
  const origins = String(vars.ALLOWED_ORIGINS || "").split(",").map((origin) => origin.trim()).sort();
  const expectedOrigins = e.hosts.map((host) => "https://" + host).sort();
  if (JSON.stringify(origins) !== JSON.stringify(expectedOrigins)) errors.push(`${where}: origin allowlist must match its HTTPS routes`);

  const hosts = (c.routes || []).map(hostOf);
  if (JSON.stringify([...hosts].sort()) !== JSON.stringify([...e.hosts].sort())) errors.push(`${where}: routes are [${hosts.join(", ")}], expected [${e.hosts.join(", ")}]`);

  const dbs = c.d1_databases || [];
  if (!dbs.some((d) => d.binding === "DB")) errors.push(`${where}: missing the DB (D1) binding`);
  if (name !== "production") {
    for (const h of hosts) if (PROD_HOSTS.includes(h)) errors.push(`${where}: routes the PRODUCTION domain ${h}`);
    for (const d of dbs) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(d.database_id || "")) {
        errors.push(`${where}: D1 binding ${d.binding} has no real database_id yet ("${d.database_id}"). Run: npx wrangler d1 create ${d.database_name}  and paste the id.`);
      }
      if (prodDbIds.has(d.database_id)) errors.push(`${where}: D1 binding ${d.binding} uses the PRODUCTION database`);
      if (d.remote) errors.push(`${where}: D1 binding ${d.binding} must not set "remote"`);
    }
    for (const k of ["kv_namespaces", "r2_buckets", "send_email", "services"]) if ((c[k] || []).length) errors.push(`${where}: unexpected ${k} binding`);
  }
}

for (const environment of ["production", "staging"]) {
  const suffix = environment === "staging" ? "-staging" : "";
  const scheduler = read("wrangler.outreach-scheduler.jsonc", suffix ? "staging" : undefined);
  const [dispatchBinding] = scheduler?.services ?? [];
  const site = configs[environment];
  if (!scheduler || scheduler.name !== `muffin-data-outreach-scheduler${suffix}` ||
      !/worker[\\/]outreach-scheduler\.js$/.test(scheduler.main || "") || scheduler.workers_dev !== false ||
      scheduler.preview_urls !== false || scheduler.routes?.length || scheduler.assets || scheduler.triggers?.crons?.length ||
      scheduler.vars?.PRIVATE_DISPATCH_ENABLED !== "false" || Object.keys(scheduler.vars ?? {}).length !== 1 ||
      site?.vars?.PRIVATE_DISPATCH_ENABLED !== "false" || site?.vars?.PRIVATE_DISPATCH_MODE !== "disabled" ||
      scheduler.services?.length !== 1 || dispatchBinding?.binding !== "GOVERNANCE_DISPATCH" ||
      dispatchBinding?.service !== `muffin-data${suffix}` || dispatchBinding?.entrypoint !== "PrivateDispatch" ||
      dispatchBinding?.environment ||
      ["d1_databases", "send_email", "kv_namespaces", "r2_buckets"].some((key) => scheduler[key]?.length)) {
    errors.push(`${environment}: outreach scheduler must stay private and disabled with only its own named governance binding and no cron`);
  }
}

const adapterConfig = "wrangler.outreach-transport.jsonc";
const adapters = {
  production: { config: read(adapterConfig), name: "muffin-data-outreach-transport" },
  development: { config: read(adapterConfig, "development"), name: "muffin-data-outreach-transport-dev" },
  staging: { config: read(adapterConfig, "staging"), name: "muffin-data-outreach-transport-staging" },
};
const mailBindings = prod?.services ?? [];
if (mailBindings.length !== 1 || mailBindings[0]?.binding !== "OUTREACH_TRANSPORT" ||
    mailBindings[0]?.service !== adapters.production.name ||
    mailBindings[0]?.environment || mailBindings[0]?.entrypoint) {
  errors.push("only production may bind the default entrypoint of the production outreach adapter");
}
for (const [environment, { config, name }] of Object.entries(adapters)) {
  if (!config) continue;
  if (config.name !== name || !/worker[\\/]outreach-transport\.js$/.test(config.main || "") ||
      config.compatibility_date !== prod?.compatibility_date || config.workers_dev !== false ||
      config.preview_urls !== false || config.routes?.length || config.assets ||
      config.observability?.enabled !== false || config.triggers?.crons?.length ||
      config.vars?.OUTREACH_ADAPTER_ENV !== environment || config.vars?.OUTREACH_ADAPTER_ENABLED !== "false" ||
      config.vars?.OUTREACH_ADAPTER_READ_ENABLED !== "false" || Object.keys(config.vars ?? {}).length !== 3 ||
      ["services", "d1_databases", "send_email", "kv_namespaces", "r2_buckets"].some((key) => config[key]?.length) ||
      (environment !== "production" && config.secrets?.required?.length)) {
    errors.push(`${name}: adapter must be private, disabled and isolated from website and storage bindings`);
  }
}

// Production must never be wired to a test database (e.g. added by `wrangler d1 create` without -c).
const testDbIds = new Set(["development", "staging"].flatMap((n) => (configs[n]?.d1_databases || []).map((d) => d.database_id)));
for (const d of prod?.d1_databases || []) {
  if (testDbIds.has(d.database_id) || /-(dev|staging)$/.test(d.database_name || "")) {
    errors.push(`wrangler.jsonc (production): binding ${d.binding} points at test database ${d.database_name}. Remove it from wrangler.jsonc.`);
  }
}

const dev = configs.development?.d1_databases?.[0]?.database_id;
const stg = configs.staging?.d1_databases?.[0]?.database_id;
if (dev && stg && dev === stg && !dev.startsWith("PASTE-")) errors.push("development and staging share one D1 database; give each its own");
const names = Object.values(configs).filter(Boolean).map((c) => c.name);
if (new Set(names).size !== names.length) errors.push(`Worker names are not unique: ${names.join(", ")}`);

const target = (process.argv.find((a) => a.startsWith("--env=")) || "").slice(6);
if (target) {
  if (!ENVS[target]) errors.push(`unknown --env=${target}`);
  else console.log(`target: ${target} → ${ENVS[target].config} → Worker ${ENVS[target].worker} → https://${ENVS[target].hosts.at(-1)}`);
}

if (errors.length) { console.error(errors.map((e) => "✗ " + e).join("\n")); process.exit(1); }
console.log(`✓ environments isolated: ${Object.entries(ENVS).map(([n, e]) => `${n}=${e.worker}`).join(", ")}`);
