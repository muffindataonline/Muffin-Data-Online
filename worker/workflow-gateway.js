import { handleInternalRequest } from "./internal-routes.js";

const prefix = "/internal/workflow";
const canonical = "https://www.muffindata.online";
export const STAGING_EMAIL_DESK_STATUS_PATH = "/internal/workflow/outreach/status";
const stagingOrigin = "https://staging.muffindata.online";
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const roles = ["EMAIL_DESK", "COMMERCIAL_DESK", "EXEC_REPORT"];
const paths = new Set([
  "/outreach/status", "/outreach/readiness-check", "/outreach/reserve", "/outreach/dispatch",
  "/suppressions/screen", "/suppressions/import",
  "/mail/reply/reserve", "/mail/reply/dispatch",
]);

function decodeBase64Url(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("invalid_jwt");
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (character) => character.charCodeAt(0));
}

export async function verifyWorkflowAccess(assertion, env, fetchKeys = fetch, now = Math.floor(Date.now() / 1000)) {
  const issuer = env.OUTREACH_ACCESS_ISSUER;
  const audience = env.OUTREACH_ACCESS_AUDIENCE;
  if (typeof issuer !== "string" || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ||
      !audience || typeof assertion !== "string" || assertion.length > 8192) return null;
  const ids = roles.map((role) => env["OUTREACH_ACCESS_" + role]);
  if (ids.some((id) => !id) || new Set(ids).size !== roles.length) return null;
  try {
    const parts = assertion.split(".");
    if (parts.length !== 3) return null;
    const [headerBytes, claimsBytes, signature] = parts;
    const header = JSON.parse(decoder.decode(decodeBase64Url(headerBytes)));
    const claims = JSON.parse(decoder.decode(decodeBase64Url(claimsBytes)));
    const role = roles[ids.indexOf(claims.common_name)];
    if (!role || header.alg !== "RS256" || !/^[A-Za-z0-9_-]{1,128}$/.test(header.kid ?? "") ||
        claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(audience) ||
        !Number.isInteger(claims.exp) || claims.exp <= now ||
        (claims.nbf !== undefined && (!Number.isInteger(claims.nbf) || claims.nbf > now))) return null;
    const response = await fetchKeys(issuer + "/cdn-cgi/access/certs", {
      redirect: "manual", signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const { keys } = await response.json();
    const jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA" && key.alg === "RS256");
    if (!jwk) return null;
    const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
    const valid = await crypto.subtle.verify(algorithm, key, decodeBase64Url(signature), encoder.encode(headerBytes + "." + claimsBytes));
    return valid ? role : null;
  } catch {
    return null;
  }
}

export async function handleStagingEmailDeskStatus(request, env) {
  const headers = { "Cache-Control": "no-store" };
  if (request.url !== stagingOrigin + STAGING_EMAIL_DESK_STATUS_PATH) {
    return new Response(null, { status: 404, headers });
  }
  if (request.method !== "GET") {
    return new Response(null, { status: 405, headers: { ...headers, Allow: "GET" } });
  }
  const key = env.OUTREACH_STAGING_SIGNING_KEY;
  const expires = request.headers.get("x-muffin-staging-expires");
  const signature = request.headers.get("x-muffin-staging-signature");
  const now = Math.floor(Date.now() / 1000);
  if (!/^[0-9a-f]{64}$/.test(key ?? "") ||
      !/^[0-9]{10}$/.test(expires ?? "") || Number(expires) <= now || Number(expires) > now + 60 ||
      !/^[A-Za-z0-9_-]{43}$/.test(signature ?? "")) {
    return new Response(null, { status: 401, headers });
  }
  const secret = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const input = encoder.encode(`muffin-staging-email-desk-v1\nGET\n${request.url}\n${expires}`);
  if (!await crypto.subtle.verify("HMAC", secret, decodeBase64Url(signature), input)) {
    return new Response(null, { status: 401, headers });
  }
  return Response.json({ ok: true, environment: "staging", sending_enabled: false }, { headers });
}

export async function handleWorkflowGateway(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.slice(prefix.length);
  if (url.origin !== canonical || !paths.has(path)) return new Response(null, { status: 404 });
  const role = await verifyWorkflowAccess(request.headers.get("cf-access-jwt-assertion"), env);
  const token = role && env["INTERNAL_TOKEN_" + role];
  if (!token) return new Response(null, { status: 401 });
  const forwarded = new Request(canonical + "/internal" + path, request);
  forwarded.headers.set("authorization", "Bearer " + token);
  forwarded.headers.delete("x-workflow-id");
  forwarded.headers.delete("cf-access-jwt-assertion");
  return handleInternalRequest(forwarded, env);
}
