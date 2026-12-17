import { createHmac, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";

export function probeClient(environment, env = process.env, transport = fetch) {
  const base = environment === "staging" ? "https://staging.muffindata.online" :
    environment === "development" ? "https://dev.muffindata.online" : null;
  const { CF_ACCESS_CLIENT_ID: id, CF_ACCESS_CLIENT_SECRET: secret, NONPROD_PROBE_KEY: key } = env;
  if (!base || !/^[0-9a-f]{32}\.access$/.test(id ?? "") || !/^\S{16,}$/.test(secret ?? "") ||
      !/^[a-f0-9]{64}$/.test(key ?? "")) throw Error("Missing or invalid probe configuration");
  const paths = ["/release.json", "/api/health"];
  if (environment === "staging") paths.push("/internal/workflow/outreach/status");
  async function get(url, { headers = {} } = {}) {
    if (!paths.some(path => url === base + path)) throw Error("Invalid probe target");
    const stamp = String(Math.floor(Date.now()/1000));
    const nonce = randomBytes(16).toString("hex");
    const proof = createHmac("sha256", key).update(["muffin-probe-v2", id, url, stamp, nonce,
      headers["x-muffin-staging-expires"] ?? "", headers["x-muffin-staging-signature"] ?? ""].join("\n")).digest("hex");
    return transport(url, { method: "GET", redirect: "error", signal: AbortSignal.timeout(10000),
      headers: { ...headers, "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret,
        "x-muffin-probe": [stamp, nonce, proof].join(".") } });
  }
  return { base, get };
}

export async function smoke(environment, tree, env, transport) {
  if (!/^[0-9a-f]{40}$/.test(tree ?? "")) throw Error("Missing release tree");
  const { base, get } = probeClient(environment, env, transport);
  for (const path of ["/release.json", "/api/health"]) {
    const response = await get(base + path);
    if (response.status !== 200 || response.headers.get("x-muffindata-env") !== environment ||
        !/^noindex/i.test(response.headers.get("x-robots-tag") ?? "")) throw Error("Invalid environment response");
    const data = await response.json();
    if (path === "/release.json" ? data.tree !== tree : data.ok !== true || data.service !== "muffin-data")
      throw Error("Incorrect release or health");
  }
}

export async function preflightAccess(environment, env = process.env, transport = fetch) {
  // A healthy legacy endpoint can ignore proofs. Require Worker denials on
  // both a corrupted MAC and the exact replay of a successful health GET.
  const fail = () => { throw Error("Authenticated read-only Access preflight failed"); };
  const { base, get } = probeClient(environment, env, async (url, init) => {
    const proof = init.headers["x-muffin-probe"];
    const request = value => transport(url, {
      ...init, signal: AbortSignal.timeout(10000),
      headers: { ...init.headers, "x-muffin-probe": value },
    });
    const deny = async value => {
      const res = await request(value);
      if (res.status !== 401 || res.redirected || (res.url && res.url !== url) ||
          res.headers.get("x-muffin-probe-denied") !== "1") fail();
    };
    await deny(proof.slice(0, -1) + (proof.endsWith("0") ? "1" : "0"));
    const response = await request(proof);
    if (response.status !== 200 || response.redirected) fail();
    await deny(proof);
    const age = Math.floor(Date.now()/1000) - Number(proof.split(".")[0]);
    if (age < 0 || age > 25) fail();
    return response;
  });
  const url = base + "/api/health";
  const response = await get(url);
  if (response.status !== 200 || response.url && response.url !== url ||
      response.headers.get("x-muffindata-env") !== environment ||
      !/^application\/json(?:;|$)/i.test(response.headers.get("content-type") ?? "") ||
      !/^noindex/i.test(response.headers.get("x-robots-tag") ?? "")) {
    throw Error("Authenticated read-only Access preflight failed");
  }
  let data;
  try { data = await response.json(); } catch { throw Error("Authenticated read-only Access preflight failed"); }
  const keys = Object.keys(data ?? {}).sort();
  if (JSON.stringify(keys) !== JSON.stringify(["ok", "service", "time"]) ||
      data.ok !== true || data.service !== "muffin-data" ||
      typeof data.time !== "string" || !Number.isFinite(Date.parse(data.time))) {
    throw Error("Authenticated read-only Access preflight failed");
  }
  return true;
}

// Both smoke-test.sh and the nonproduction rollback workflow use this CLI.
export async function verifyRelease(target, tree, env = process.env, transport = fetch) {
  if (!/^[0-9a-f]{40}$/.test(tree ?? "")) throw Error("Missing release tree");
  await preflightAccess(target, env, transport);
  await smoke(target, tree, env, transport);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === "preflight") await preflightAccess(process.argv[3]);
    else await verifyRelease(process.argv[2], process.argv[3]);
  }
  catch { console.error("Protected read-only release probe failed"); process.exitCode = 1; }
}
