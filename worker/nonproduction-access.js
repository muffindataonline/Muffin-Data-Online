import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";

const responseHeaders = { "cache-control": "no-store", "x-content-type-options": "nosniff" };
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
    const { payload } = await jwtVerify(assertion, remoteKeys(issuer, fetchKeys), {
      algorithms: ["RS256"],
      issuer,
      audience,
      requiredClaims: ["exp", "sub", "email"],
    });
    return typeof payload.sub === "string" && payload.sub.length > 0 &&
      typeof payload.email === "string" && emails.includes(payload.email.toLowerCase());
  } catch {
    return false;
  }
}

export async function guardNonProductionRequest(request, env, fetchKeys = globalThis.fetch) {
  if (await authorizeNonProductionRequest(request, env, fetchKeys)) return null;
  return new Response(null, { status: 401, headers: responseHeaders });
}
