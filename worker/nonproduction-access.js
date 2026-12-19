import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";

const responseHeaders = { "x-muffin-probe-denied": "1", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const resolversByFetch = new WeakMap();

function remoteKeys(issuer, fetchKeys) {
  let byIssuer = resolversByFetch.get(fetchKeys);
  if (!byIssuer) {
    byIssuer = new Map();
    resolversByFetch.set(fetchKeys, byIssuer);
  }
  let resolver = byIssuer.get(issuer);
  if (!resolver) {
    resolver = createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"), {
      timeoutDuration: 3000,
      cooldownDuration: 5000,
      cacheMaxAge: 300000,
      [customFetch]: fetchKeys,
    });
    byIssuer.set(issuer, resolver);
  }
  return resolver;
}

/** Verify a Cloudflare Access assertion for development and staging only. */
export async function authorizeNonProductionRequest(request, env, fetchKeys = globalThis.fetch) {
  const host = new URL(request.url).hostname;
  if (env?.APP_ENV === undefined) return ["localhost", "127.0.0.1", "[::1]"].includes(host);
  if (env.APP_ENV === "production") return ["www.muffindata.online", "muffindata.online"].includes(host);
  if (env?.APP_ENV !== "development" && env?.APP_ENV !== "staging") return false;

  const url = new URL(request.url);
  const staging = env.APP_ENV === "staging";
  if (host !== (staging ? "staging.muffindata.online" : "dev.muffindata.online")) return false;
  const assertion = request.headers.get("cf-access-jwt-assertion");
  const issuer = env.NONPROD_ACCESS_ISSUER;
  const audience = env.NONPROD_ACCESS_AUDIENCE;
  const configuredEmails = env.NONPROD_ACCESS_EMAILS;
  if (!assertion || assertion.length > 8192 ||
      !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer ?? "") ||
      typeof audience !== "string" || !audience || typeof configuredEmails !== "string") return false;

  const emails = configuredEmails.split(",").map((email) => email.trim().toLowerCase());
  if (emails.length === 0 || emails.some((email) => !/^[^@,\s*]+@[^@,\s*]+$/.test(email))) return false;

  try {
    const machineAud = env.NONPROD_PROBE_AUDIENCE;
    const { payload } = await jwtVerify(assertion, remoteKeys(issuer, fetchKeys), {
      algorithms: ["RS256"],
      issuer,
      audience: machineAud && machineAud !== audience ? [audience, machineAud] : audience,
      requiredClaims: ["exp", "sub"],
    });
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (payload.type !== "app" || audiences.length !== 1) return false;
    const service = payload.common_name !== undefined || payload.service_token_id !== undefined;
    if (!service && ["cf-access-client-id", "cf-access-client-secret", "x-muffin-probe"].some(h => request.headers.has(h))) return false;
    if (service || audiences[0] !== audience) {
      const client = env.NONPROD_PROBE_CLIENT_ID;
      if (!/^[a-f0-9]{64}$/.test(machineAud ?? "") || machineAud === audience || audiences[0] !== machineAud ||
          !/^[a-f0-9]{32}\.access$/.test(client ?? "") ||
          request.method !== "GET" || request.body || url.protocol !== "https:" || url.port ||
          request.url !== url.origin + url.pathname ||
          !["/release.json", "/api/health", ...(staging ? ["/internal/workflow/outreach/status"] : [])].includes(url.pathname)) return false;
      // Access issues the narrower app AUD to both policy types. A founder
      // on this AUD gets only the same GET paths, never general site access.
      if (!service) {
        return typeof payload.sub === "string" && payload.sub.length > 0 &&
          typeof payload.email === "string" && emails.includes(payload.email.toLowerCase());
      }
      if (payload.common_name !== client || payload.email !== undefined || payload.sub !== "" ||
          (payload.service_token_id !== undefined && payload.service_token_id !== client)) return false;
      return await verifyProbe(request, env);
    }
    return typeof payload.sub === "string" && payload.sub.length > 0 &&
      typeof payload.email === "string" && emails.includes(payload.email.toLowerCase());
  } catch {
    return false;
  }
}

// Every isolate must obtain the same atomic claim. No local fallback.
async function verifyProbe(request, env) {
  const proof = request.headers.get("x-muffin-probe") ?? "";
  const key = env.NONPROD_PROBE_KEY;
  if (!/^[a-f0-9]{64}$/.test(key ?? "") || !/^\d{10}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(proof)) return false;
  const [stamp, nonce, mac] = proof.split(".");
  const now = Math.floor(Date.now() / 1000);
  if (+stamp > now + 5 || now - +stamp > 30) return false;
  const bytes = new TextEncoder();
  const hmac = await crypto.subtle.importKey("raw", bytes.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const input = ["muffin-probe-v2", env.NONPROD_PROBE_CLIENT_ID, request.url, stamp, nonce,
    request.headers.get("x-muffin-staging-expires") ?? "", request.headers.get("x-muffin-staging-signature") ?? ""].join("\n");
  if (!await crypto.subtle.verify("HMAC", hmac, Uint8Array.from(mac.match(/../g), v => parseInt(v, 16)), bytes.encode(input))) return false;
  const namespace = env.PROBE_NONCES;
  if (!namespace) return false;
  const data = bytes.encode(["probe-v1", env.APP_ENV, env.NONPROD_PROBE_CLIENT_ID, nonce].join("\n"));
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  // A replaced namespace could otherwise silently start with empty replay state.
  const id = namespace.idFromName("muffin-probes:" + env.APP_ENV);
  const expected = env.NONPROD_PROBE_OBJECT_ID;
  if (!/^[a-f0-9]{64}$/.test(expected ?? "") || id.toString() !== expected) return false;
  const stub = namespace.get(id);
  let timer;
  try {
    const result = await Promise.race([
      stub.claim(env.APP_ENV, digest, Number(stamp)),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), 1500); }),
    ]);
    return result === true && Math.floor(Date.now() / 1000) <= Number(stamp) + 30;
  } finally {
    clearTimeout(timer);
  }
}

export async function guardNonProductionRequest(request, env, fetchKeys = globalThis.fetch) {
  if (await authorizeNonProductionRequest(request, env, fetchKeys)) return null;
  return new Response(null, { status: 401, headers: responseHeaders });
}
