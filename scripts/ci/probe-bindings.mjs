import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { probeClient } from "./access-probe.mjs";
import identity from "../../shared/business-identity.json" with { type: "json" };

const digest = value => createHash("sha256").update(value).digest("hex");
const targets = {
  staging: ["muffin-data-staging", "ebf9714c-3ebc-4807-96fb-35c7fbf13ce7"],
  development: ["muffin-data-dev", "2807f35d-243a-4e3d-b32f-c879310dbd8b"],
};

// Only a version previously tested with this probe contract is eligible.
// The reviewed pin comes from the protected environment, never from dispatch input.
export function verifyRollback(target, version, tree, pin) {
  if (!Object.hasOwn(targets, target) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(version ?? "") ||
      !/^[0-9a-f]{40}$/.test(tree ?? "") ||
      pin !== ["probe-v4", target, version, tree].join(":")) {
    throw Error("Unverified rollback target");
  }
}

export async function preflight(environment, env, transport = fetch) {
  const stop = () => { throw Error("Protected Worker binding verification failed"); };
  const founderDigest = env.SHARED_FOUNDER_AUDIENCE_SHA256;
  const developmentAudienceDigest = env.DEVELOPMENT_ACCESS_AUDIENCE_SHA256;
  const stagingAudienceDigest = env.STAGING_ACCESS_AUDIENCE_SHA256 || undefined;
  const expectedDigest = environment === "development" ? developmentAudienceDigest :
    environment === "staging" ? stagingAudienceDigest : undefined;
  // Development can bootstrap before Staging exists. Staging always checks both pins.
  const audienceDigests = [founderDigest, developmentAudienceDigest];
  if (environment !== "development" || stagingAudienceDigest !== undefined) {
    audienceDigests.push(stagingAudienceDigest);
  }
  if (audienceDigests.some(value => !/^[a-f0-9]{64}$/.test(value ?? "")) ||
      new Set(audienceDigests).size !== audienceDigests.length || !expectedDigest) stop();
  if (!Object.hasOwn(targets, environment) || env.CLOUDFLARE_ACCOUNT_ID !== identity.cloudflareAccountId ||
      !env.CLOUDFLARE_API_TOKEN || env.PROBE_TARGET !== environment) stop();
  probeClient(environment, env);
  const [worker, id] = targets[environment];
  const response = await transport("https://api.cloudflare.com/client/v4/accounts/" + identity.cloudflareAccountId +
    "/workers/scripts/" + worker + "/settings", { method: "GET", redirect: "error", signal: AbortSignal.timeout(10000),
    headers: { Authorization: "Bearer " + env.CLOUDFLARE_API_TOKEN } });
  if (!response.ok) stop();
  const data = await response.json();
  const bindings = data.result?.bindings;
  if (data.success !== true || !Array.isArray(bindings) || new Set(bindings.map(b => b.name)).size !== bindings.length) stop();
  const map = new Map(bindings.map(b => [b.name, b]));
  const plain = name => {
    const b = map.get(name);
    if (b?.type !== "plain_text" || typeof b.text !== "string" || !b.text) stop();
    return b.text;
  };
  if (bindings.some(b => ["OUTREACH_TRANSPORT", "OUTREACH_TRANSPORT_KEY", "HOSTINGER_MAILBOX_RESOURCE_ID", "CF_ACCESS_CLIENT_SECRET", "RESEND_API_KEY", "HOSTINGER_AGENTIC_MAIL_API_TOKEN", "PRIVATE_DISPATCH_KEY"].includes(b.name))) stop();
  // Optional flags preserved by Wrangler must be explicitly off when present.
  for (const name of ["OUTREACH_ADAPTER_ENABLED", "OUTREACH_ADAPTER_READ_ENABLED", "MONITOR_ENABLED", "DISPATCH_ENABLED"]) {
    if (map.has(name) && plain(name) !== "false") stop();
  }
  const coordinators = bindings.filter(b => b.type === "durable_object_namespace");
  if (coordinators.length !== 1 || coordinators[0].name !== "PROBE_NONCES" ||
      coordinators[0].class_name !== "ProbeNonces" || coordinators[0].environment ||
      coordinators[0].script_name !== "muffin-data-probe-nonces-" + environment) stop();
  const db = bindings.filter(b => b.type === "d1");
  if (db.length !== 1 || db[0].name !== "DB" || db[0].id !== id ||
      plain("APP_ENV") !== environment || plain("OUTREACH_SENDING_ENABLED") !== "false" ||
      plain("OUTREACH_GOVERNANCE_ENABLED") !== "false" ||
      ((environment === "staging" || map.has("PRIVATE_DISPATCH_MODE")) && plain("PRIVATE_DISPATCH_MODE") !== "disabled") ||
      ((environment === "staging" || map.has("PRIVATE_DISPATCH_ENABLED")) && plain("PRIVATE_DISPATCH_ENABLED") !== "false") ||
      plain("NONPROD_ACCESS_ISSUER") !== "https://white-sun-f5cf.cloudflareaccess.com" ||
      digest(plain("NONPROD_ACCESS_AUDIENCE")) !== founderDigest ||
      plain("NONPROD_ACCESS_EMAILS") !== env.EXPECTED_ACCESS_EMAIL ||
      !/^[^@,\s*]+@[^@,\s*]+$/.test(env.EXPECTED_ACCESS_EMAIL ?? "") ||
      !/^[a-f0-9]{64}$/.test(env.EXPECTED_PROBE_OBJECT_ID ?? "") ||
      plain("NONPROD_PROBE_OBJECT_ID") !== env.EXPECTED_PROBE_OBJECT_ID ||
      plain("NONPROD_PROBE_CLIENT_ID") !== env.CF_ACCESS_CLIENT_ID ||
      plain("NONPROD_PROBE_AUDIENCE") !== env.EXPECTED_PROBE_AUD ||
      !/^[a-f0-9]{64}$/.test(env.EXPECTED_PROBE_AUD ?? "") || digest(env.EXPECTED_PROBE_AUD) !== expectedDigest ||
      map.get("NONPROD_PROBE_KEY")?.type !== "secret_text" ||
      (environment === "staging" && map.get("OUTREACH_STAGING_SIGNING_KEY")?.type !== "secret_text")) stop();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[3] === "--rollback") {
      verifyRollback(process.argv[2], process.env.VERSION_ID, process.env.PREVIOUS_TREE, process.env.APPROVED_ROLLBACK);
    }
    await preflight(process.argv[2], process.env);
  }
  catch { console.error("Worker bindings absent, inaccessible or inconsistent"); process.exitCode = 1; }
}
