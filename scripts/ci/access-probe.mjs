import { createHmac, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";

// Only locally defined categories may reach Actions logs. Never include a URL,
// Location, raw body, JWT or an exception supplied by the transport.
class ProbeFailure extends Error {}
function reject(code) { throw new ProbeFailure("Access preflight failed: " + code); }
function inspectResponse(res, url) {
  if (res.redirected || (res.url && res.url !== url)) reject("unexpected-origin");
  if (res.status >= 300 && res.status < 400) {
    let login = false;
    try {
      const location = new URL(res.headers.get("location"));
      login = location.origin === "https://white-sun-f5cf.cloudflareaccess.com" &&
        location.pathname === "/cdn-cgi/access/login/" + new URL(url).hostname;
    } catch { /* malformed redirects are denied too */ }
    reject(login ? "access-login" : "unexpected-redirect");
  }
  return res;
}
function requireSuccess(res) {
  if ([401,403].includes(res.status)) reject(res.headers.get("x-muffin-probe-denied") === "1" ?
    "worker-denied" : "access-or-upstream-denied");
  if (res.status !== 200) reject("unexpected-http-status");
  if (!/^application\/json(?:;|$)/i.test(res.headers.get("content-type") ?? "")) reject("non-json");
}

export function probeClient(environment, env = process.env, transport = fetch) {
  const base = environment === "staging" ? "https://staging.muffindata.online" :
    environment === "development" ? "https://dev.muffindata.online" : null;
  const { CF_ACCESS_CLIENT_ID: id, CF_ACCESS_CLIENT_SECRET: secret, NONPROD_PROBE_KEY: key } = env;
  if (!base || !/^[0-9a-f]{32}\.access$/.test(id ?? "") || !/^\S{16,}$/.test(secret ?? "") ||
      !/^[a-f0-9]{64}$/.test(key ?? "")) throw new ProbeFailure("Missing or invalid probe configuration");
  const paths = ["/release.json", "/api/health"];
  if (environment === "staging") paths.push("/internal/workflow/outreach/status");
  async function get(url, { headers = {} } = {}) {
    if (!paths.some(path => url === base + path)) throw Error("Invalid probe target");
    const stamp = String(Math.floor(Date.now()/1000));
    const nonce = randomBytes(16).toString("hex");
    const proof = createHmac("sha256", key).update(["muffin-probe-v2", id, url, stamp, nonce,
      headers["x-muffin-staging-expires"] ?? "", headers["x-muffin-staging-signature"] ?? ""].join("\n")).digest("hex");
    const response = await transport(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(10000),
      headers: { ...headers, "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret,
        "x-muffin-probe": [stamp, nonce, proof].join(".") } });
    return inspectResponse(response, url);
  }
  return { base, get };
}

export async function smoke(environment, tree, env, transport) {
  if (!/^[0-9a-f]{40}$/.test(tree ?? "")) throw Error("Missing release tree");
  const { base, get } = probeClient(environment, env, transport);
  for (const path of ["/release.json", "/api/health"]) {
    const response = await get(base + path);
    requireSuccess(response);
    if (response.headers.get("x-muffindata-env") !== environment ||
        !/^noindex(?:\s*,|$)/i.test(response.headers.get("x-robots-tag") ?? "")) reject("environment-mismatch");
    let data;
    try { data = await response.json(); } catch { reject("malformed-json"); }
    if (path === "/release.json") {
      if (data?.app !== "muffin-data" || data.tree !== tree ||
          !/^[a-f0-9]{40}$/.test(data.commit ?? "") ||
          (env.EXPECTED_RELEASE_COMMIT !== undefined && data.commit !== env.EXPECTED_RELEASE_COMMIT) ||
          (env.EXPECTED_BUILD_RUN !== undefined && data.build_run_id !== env.EXPECTED_BUILD_RUN))
        reject("release-identity");
    } else if (data?.ok !== true || data.service !== "muffin-data") reject("health-contract");
  }
}

export async function preflightAccess(environment, env = process.env, transport = fetch) {
  // A healthy legacy endpoint can ignore proofs. Require Worker denials on
  // both a corrupted MAC and the exact replay of a successful health GET.
  const fail = () => reject("proof-enforcement-or-health-contract");
  const { base, get } = probeClient(environment, env, async (url, init) => {
    const proof = init.headers["x-muffin-probe"];
    const request = async value => inspectResponse(await transport(url, {
      ...init, signal: AbortSignal.timeout(10000),
      headers: { ...init.headers, "x-muffin-probe": value },
    }), url);
    const deny = async value => {
      const res = await request(value);
      if ([401,403].includes(res.status) && res.headers.get("x-muffin-probe-denied") !== "1")
        reject("access-or-upstream-denied");
      if (res.status !== 401 || res.redirected || (res.url && res.url !== url) ||
          res.headers.get("x-muffin-probe-denied") !== "1") fail();
    };
    await deny(proof.slice(0, -1) + (proof.endsWith("0") ? "1" : "0"));
    const response = await request(proof);
    requireSuccess(response);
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
    reject("health-contract");
  }
  let data;
  try { data = await response.json(); } catch { reject("malformed-json"); }
  const keys = Object.keys(data ?? {}).sort();
  if (JSON.stringify(keys) !== JSON.stringify(["ok", "service", "time"]) ||
      data.ok !== true || data.service !== "muffin-data" ||
      typeof data.time !== "string" || !Number.isFinite(Date.parse(data.time))) {
    reject("health-contract");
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
  catch (error) {
    console.error(error instanceof ProbeFailure ? error.message : "Protected read-only release probe failed");
    process.exitCode = 1;
  }
}
