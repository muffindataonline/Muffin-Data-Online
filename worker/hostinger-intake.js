import { validMessageId } from "./hostinger-mail.js";
import identity from "../shared/business-identity.json" with { type: "json" };
import { bearerMatches, readBoundedJson, sha256 } from "./mail-http.js";
import { EMAIL_DESK_WORKFLOW } from "./outreach-governance.js";

const digest = /^[a-f0-9]{64}$/;
const email = /^[^@\s\x00-\x1f\x7f]+@[^@\s\x00-\x1f\x7f]+\.[^@\s\x00-\x1f\x7f]+$/;

export async function receiveHostingerEvent(request, env) {
  const response = (status) => new Response(null, { status, headers: { "cache-control": "no-store" } });
  if (env.APP_ENV !== "production" || env.HOSTINGER_INBOUND_ENABLED !== "true" ||
      new URL(request.url).origin !== "https://www.muffindata.online") return response(404);
  if (request.method !== "POST") return response(405);
  if (!bearerMatches(request, env.HOSTINGER_WEBHOOK_SECRET)) return response(401);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) return response(415);
  let body;
  try {
    body = await readBoundedJson(request.body);
    const data = body.parse();
    if (!data || typeof data !== "object" || Array.isArray(data)) return response(400);
  } catch (error) {
    return response(error.message === "body_too_large" ? 413 : 400);
  }
  try {
    const key = await sha256(body.text);
    await env.DB.prepare(`INSERT INTO hostinger_webhook_hints (body_digest, received_at)
      VALUES (?1, ?2) ON CONFLICT(body_digest) DO NOTHING`).bind(key, new Date().toISOString()).run();
    return response(200);
  } catch {
    return response(503);
  }
}

export async function requestTransport(env, path, payload) {
  if (env.APP_ENV !== "production" || !env.OUTREACH_TRANSPORT_KEY || !env.OUTREACH_TRANSPORT?.fetch) {
    throw new Error("transport_unavailable");
  }
  const response = await env.OUTREACH_TRANSPORT.fetch(new Request("https://outreach-transport.internal" + path, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/json", authorization: "Bearer " + env.OUTREACH_TRANSPORT_KEY },
    body: JSON.stringify(payload),
  }));
  if (!response.ok) throw new Error("transport_unavailable");
  return (await readBoundedJson(response.body)).parse();
}

export async function reconcileInbox(db, env, { page, since }, now) {
  const result = await requestTransport(env, "/inbox", { page, since });
  if (!Array.isArray(result.messages) || result.messages.length > 50 || result.page !== page) {
    throw new Error("invalid_inbox_response");
  }
  const statements = [];
  let unverified = 0;
  for (const row of result.messages) {
    const at = Date.parse(row.date);
    if (row.folder !== "INBOX" || !Number.isSafeInteger(row.uid) || row.uid <= 0 ||
        typeof row.sender !== "string" || row.sender.length > 254 || !email.test(row.sender) ||
        !row.addressedToMailbox || !validMessageId(row.messageId) || !Number.isFinite(at)) {
      unverified++;
      continue;
    }
    const key = await sha256(row.messageId);
    statements.push(db.prepare(`INSERT INTO hostinger_inbox_messages
      (message_digest, inbox_uid, sender_email, received_at, recorded_at)
      SELECT ?1, ?2, ?3, ?4, ?5 WHERE NOT EXISTS (
        SELECT 1 FROM hostinger_inbox_messages WHERE inbox_uid = ?2 AND message_digest <> ?1
      ) ON CONFLICT(message_digest) DO NOTHING`)
      .bind(key, row.uid, row.sender, new Date(at).toISOString(), now));
  }
  const writes = statements.length ? await db.batch(statements) : [];
  return {
    page, total_pages: result.totalPages, examined: result.messages.length, needs_review: unverified,
    inserted: writes.reduce((total, write) => total + write.meta.changes, 0),
  };
}

export async function getSentProof(db, env, outreachId) {
  const row = await db.prepare(`SELECT l.state, i.recipient
    FROM outreach_ledger l JOIN hostinger_dispatch_intents i ON i.outreach_id = l.outreach_id
    WHERE l.outreach_id = ?1 AND l.sending_workflow = ?2`).bind(outreachId, EMAIL_DESK_WORKFLOW).first();
  if (!row || !["sending", "accepted", "ambiguous", "failed"].includes(row.state)) return null;
  const { proof } = await requestTransport(env, "/sent-evidence", { outreach_id: outreachId, to: row.recipient });
  return typeof proof === "string" && digest.test(proof) ? "hostinger-sent-" + proof : null;
}

export async function verifyHubSpotPortal(token) {
  if (typeof token !== "string" || !token || /[\s\x00-\x1f\x7f]/.test(token)) return "crm_unverified";
  try {
    const account = await fetch("https://api.hubapi.com/account-info/v3/details", {
      redirect: "manual", signal: AbortSignal.timeout(4500), headers: { authorization: "Bearer " + token },
    });
    if (account.status !== 200) {
      await account.body?.cancel();
      return "crm_unverified";
    }
    const details = (await readBoundedJson(account.body)).parse();
    const portalId = details && typeof details === "object" && !Array.isArray(details) ? details.portalId : null;
    if (!(typeof portalId === "number" && Number.isSafeInteger(portalId) && portalId > 0) &&
        !(typeof portalId === "string" && /^[1-9]\d*$/.test(portalId))) return "crm_unverified";
    if (String(portalId) === identity.hubspotPortal) return "portal_verified";
    console.warn("ACCOUNT_MISMATCH HubSpot");
    return "ACCOUNT_MISMATCH";
  } catch {
    return "crm_unverified";
  }
}

export async function checkInboxCrmLink(db, env, messageDigest) {
  if (typeof messageDigest !== "string" || !digest.test(messageDigest)) return "invalid_message";
  const row = await db.prepare(`SELECT i.sender_email, c.hubspot_contact_id
    FROM hostinger_inbox_messages i LEFT JOIN crm_lead_links c ON c.email = i.sender_email
    WHERE i.message_digest = ?1`).bind(messageDigest).first();
  if (!row) return "message_unknown";
  if (!row.hubspot_contact_id) return "link_requires_review";
  const token = env.HUBSPOT_INBOX_READ_TOKEN;
  if (!/^\d{1,30}$/.test(row.hubspot_contact_id) || typeof token !== "string" || !token ||
      /[\s\x00-\x1f\x7f]/.test(token)) return "crm_unverified";
  const options = { redirect: "manual", signal: AbortSignal.timeout(4500), headers: { authorization: "Bearer " + token } };
  const portal = await verifyHubSpotPortal(token);
  if (portal !== "portal_verified") return portal;
  const response = await fetch("https://api.hubapi.com/crm/v3/objects/contacts/" + row.hubspot_contact_id + "?properties=email", options);
  if (response.status !== 200) {
    await response.body?.cancel();
    return "crm_unverified";
  }
  const contact = (await readBoundedJson(response.body)).parse();
  return contact.id === row.hubspot_contact_id && contact.archived === false &&
    contact.properties?.email?.toLowerCase() === row.sender_email ? "link_verified" : "crm_unverified";
}
