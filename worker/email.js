/** Transactional email via Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email). */
import { recordResendReceipt } from "./resend-events.js";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function sendMail(env, msg) {
  if (!env.RESEND_API_KEY) { console.warn("RESEND_API_KEY not set — email skipped"); return false; }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": msg.idempotencyKey,
      },
      body: JSON.stringify({ from: env.MAIL_FROM, to: Array.isArray(msg.to) ? msg.to : [msg.to], subject: msg.subject, html: msg.html, text: msg.text, reply_to: msg.replyTo }),
    });
    if (!res.ok) console.error("Resend error", res.status);
    if (res.ok) await recordResendReceipt(env, res, msg.submissionId, msg.purpose);
    return res.ok;
  } catch {
    console.error("Resend fetch failed");
    return false;
  }
}

/** Branded, email-client-safe HTML wrapper. */
export function layout(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#F5F5F3;font-family:Arial,Helvetica,sans-serif;color:#252525">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F3;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border:1px solid #E2E2E2;border-radius:16px;overflow:hidden">
<tr><td style="padding:28px 32px;border-bottom:3px solid #C9A24A"><img src="https://www.muffindata.online/logo@2x.png" width="180" alt="Muffin Data" style="display:block;height:auto"></td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px;font-weight:normal">${esc(title)}</h1>${bodyHtml}</td></tr>
<tr><td style="padding:20px 32px;background:#F5F5F3;font-size:12px;color:#707070">© 2026 Muffin Data · <a href="https://www.muffindata.online/" style="color:#9C7A2C">muffindata.online</a> · <a href="mailto:hello@muffindata.online" style="color:#9C7A2C">hello@muffindata.online</a></td></tr>
</table></td></tr></table></body></html>`;
}

export function table(rows) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px">${rows
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #E2E2E2;color:#707070;vertical-align:top;width:38%">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #E2E2E2;white-space:pre-wrap">${esc(Array.isArray(v) ? v.join(", ") : v)}</td></tr>`)
    .join("")}</table>`;
}

export const textTable = (rows) =>
  rows.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\n");
