/** Thin API client for the Cloudflare Worker endpoints. */
import { SITE } from "@/config/site";

export async function postJSON(path, body) {
  // Preview build only: simulate a successful submission (no backend available).
  if (import.meta.env.VITE_PREVIEW) {
    await new Promise((r) => setTimeout(r, 700));
    return { ok: true, id: "PREVIEW-REF", emailed: false };
  }
  try {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => null);
    if (!data) return { ok: false, error: `Unexpected server response (${res.status}). Please email ${SITE.email}.` };
    return data;
  } catch {
    return { ok: false, error: `We couldn't reach our server. Please check your connection and try again, or email ${SITE.email}.` };
  }
}

/** POST /api/submissions/<kind> — kind is one of sell | evaluation | partner | ai-developer | contact. */
export const submitForm = (kind, data) => postJSON(`/api/submissions/${kind}`, data);
