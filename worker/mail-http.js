export async function readBoundedJson(body, maxBytes = 64 * 1024) {
  if (!body) throw new Error("missing_body");
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let result = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return { text: result + decoder.decode(), parse() { return JSON.parse(this.text); } };
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("body_too_large");
      }
      result += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function sha256(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function bearerMatches(request, expected) {
  const value = request.headers.get("authorization") ?? "";
  if (typeof expected !== "string" || !expected || value.length !== expected.length + 7 ||
      !/^Bearer /i.test(value)) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) mismatch |= value.charCodeAt(i + 7) ^ expected.charCodeAt(i);
  return mismatch === 0;
}
