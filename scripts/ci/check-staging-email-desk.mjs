import { probeClient } from "./access-probe.mjs";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { pathToFileURL } from "node:url";

const url = "https://staging.muffindata.online/internal/workflow/outreach/status";

export async function checkStagingEmailDesk(key, request = fetch) {
  assert.ok(/^[0-9a-f]{64}$/.test(key ?? ""), "Staging signing key must be configured as 64 lowercase hex characters");
  const check = (headers = {}) => request(url, { headers, redirect: "error", signal: AbortSignal.timeout(10000) });
  const anonymous = await check();
  assert.equal(anonymous.status, 401, "Unsigned gateway probe must be rejected");
  const expires = String(Math.floor(Date.now() / 1000) + 30);
  const signature = createHmac("sha256", key)
    .update(`muffin-staging-email-desk-v1\nGET\n${url}\n${expires}`)
    .digest("base64url");
  const signed = await check({
    "x-muffin-staging-expires": expires,
    "x-muffin-staging-signature": signature,
  });
  assert.equal(signed.status, 200, "Signed gateway probe must succeed");
  const result = await signed.json();
  assert.ok(result?.ok === true && result.environment === "staging" && result.sending_enabled === false,
    "Gateway must confirm staging with sending disabled");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await checkStagingEmailDesk(process.env.OUTREACH_STAGING_SIGNING_KEY, probeClient("staging").get); }
  catch { console.error("Protected staging status probe failed"); process.exit(1); }
  console.log("Staging status: unsigned HTTP 401, signed HTTP 200, sending disabled.");
}
