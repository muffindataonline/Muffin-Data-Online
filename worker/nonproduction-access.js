import { authorize } from "./mailbox-gateway.js";

const responseHeaders = { "cache-control": "no-store", "x-content-type-options": "nosniff" };

/** Protect development and staging with the existing strict Cloudflare Access JWT verifier. */
export async function authorizeNonProductionRequest(request, env, fetchKeys) {
  if (env?.APP_ENV !== "development" && env?.APP_ENV !== "staging") return true;
  return Boolean(await authorize(request, {
    MAILBOX_ACCESS_ISSUER: env.NONPROD_ACCESS_ISSUER,
    MAILBOX_ACCESS_AUDIENCE: env.NONPROD_ACCESS_AUDIENCE,
    MAILBOX_ACCESS_READER: env.NONPROD_ACCESS_EMAILS,
  }, fetchKeys));
}

export async function guardNonProductionRequest(request, env, fetchKeys) {
  if (await authorizeNonProductionRequest(request, env, fetchKeys)) return null;
  return new Response(null, { status: 401, headers: responseHeaders });
}
