import { connect } from "cloudflare:sockets";
import { sendSmtp, validSmtpMessage } from "./smtp.js";

export function createTransport(dial = connect) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.origin !== "https://outreach-transport.internal" || url.pathname !== "/send" ||
          request.method !== "POST" || env.OUTREACH_ADAPTER_ENABLED !== "true") return new Response(null, { status: 404 });
      const proof = request.headers.get("authorization");
      if (!env.OUTREACH_TRANSPORT_KEY || proof !== "Bearer " + env.OUTREACH_TRANSPORT_KEY) {
        return new Response(null, { status: 401 });
      }
      const password = env.HOSTINGER_SMTP_APP_PASSWORD;
      if (!password || /[\x00-\x1f\x7f]/.test(password) || password.length > 256) return new Response(null, { status: 503 });
      let message;
      try {
        if (Number(request.headers.get("content-length")) > 64 * 1024) return new Response(null, { status: 413 });
        message = await request.json();
      } catch {
        return new Response(null, { status: 400 });
      }
      if (!validSmtpMessage(message)) return new Response(null, { status: 400 });
      return Response.json(await sendSmtp(dial, message, password), {
        headers: { "cache-control": "no-store" },
      });
    },
  };
}

export default createTransport();
