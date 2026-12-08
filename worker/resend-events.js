const MAX_EVENT_BYTES = 64 * 1024;
const MAX_CLOCK_SKEW_SECONDS = 300;
const EVENTS = new Set([
  "email.sent", "email.delivered", "email.failed", "email.delivery_delayed",
  "email.bounced", "email.complained", "email.suppressed",
  "suppression.added", "suppression.removed",
]);
const safeId = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const decodeBase64 = (value) => Uint8Array.from(atob(value), (character) => character.charCodeAt(0));

async function readSignedBody(request) {
  if (Number(request.headers.get("content-length")) > MAX_EVENT_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(MAX_EVENT_BYTES);
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return bytes.subarray(0, size);
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, size);
      size += value.length;
    }
  } finally {
    reader.releaseLock();
  }
}

async function verifiedEvent(request, secret) {
  const eventId = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp") ?? "";
  const signatures = request.headers.get("svix-signature") ?? "";
  if (!safeId(eventId) || !/^\d{1,12}$/.test(timestamp) || signatures.length > 1024 ||
      Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > MAX_CLOCK_SKEW_SECONDS) return null;
  const body = await readSignedBody(request);
  if (!body) return null;
  const encoder = new TextEncoder();
  const prefix = encoder.encode(`${eventId}.${timestamp}.`);
  const message = new Uint8Array(prefix.length + body.length);
  message.set(prefix);
  message.set(body, prefix.length);
  const key = await crypto.subtle.importKey("raw", decodeBase64(secret.slice("whsec_".length)),
    { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const signature of signatures.split(/\s+/)) {
    if (!/^v1,[A-Za-z0-9+/]{43}=$/.test(signature)) continue;
    if (await crypto.subtle.verify("HMAC", key, decodeBase64(signature.slice(3)), message)) {
      return { eventId, event: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)) };
    }
  }
  return null;
}

export async function receiveResendEvent(request, env) {
  const secret = env.RESEND_WEBHOOK_SECRET;
  if (env.RESEND_DELIVERY_TRACKING_ENABLED !== "true" || !secret?.startsWith("whsec_")) {
    return new Response(null, { status: 404 });
  }
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  let verified;
  try {
    verified = await verifiedEvent(request, secret);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!verified) return new Response(null, { status: 400 });
  const { event, eventId } = verified;
  if (!EVENTS.has(event?.type)) return new Response(null, { status: 204 });
  const occurred = Date.parse(event.created_at);
  const providerId = event.type.startsWith("email.") ? event.data?.email_id : null;
  if (!Number.isFinite(occurred) || (event.type.startsWith("email.") && !safeId(providerId))) {
    return new Response(null, { status: 400 });
  }
  try {
    await env.DB.prepare(`INSERT INTO transactional_email_events (event_id, provider_id, event_type, occurred_at)
      VALUES (?1, ?2, ?3, ?4) ON CONFLICT(event_id) DO NOTHING`)
      .bind(eventId, providerId, event.type, new Date(occurred).toISOString()).run();
  } catch {
    return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}

export async function recordResendReceipt(env, response, submissionId, purpose) {
  if (env.RESEND_DELIVERY_TRACKING_ENABLED !== "true") return;
  try {
    const { id } = await response.json();
    if (!safeId(id)) throw new Error("invalid_provider_receipt");
    await env.DB.prepare(`INSERT INTO transactional_email_receipts (provider_id, submission_id, purpose)
      VALUES (?1, ?2, ?3) ON CONFLICT(submission_id, purpose) DO NOTHING`).bind(id, submissionId, purpose).run();
  } catch {
    console.error("Transactional acceptance receipt could not be recorded");
  }
}
