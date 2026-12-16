const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const keyPair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
const jwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
const issuer = "https://synthetic.cloudflareaccess.com";
const audience = "synthetic-environment-audience";
const email = "operator@example.test";
export const accessTestBindings = {
  NONPROD_ACCESS_ISSUER: issuer,
  NONPROD_ACCESS_AUDIENCE: audience,
  NONPROD_ACCESS_EMAILS: email,
};

const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
async function token() {
  const header = part({ alg: "RS256", kid: "synthetic-env-key" });
  const payload = part({ type: "app", iss: issuer, aud: [audience], sub: "synthetic-operator", email, exp: Math.floor(Date.now() / 1000) + 120 });
  const input = `${header}.${payload}`;
  const signature = await crypto.subtle.sign(algorithm, keyPair.privateKey, Buffer.from(input));
  return `${input}.${Buffer.from(signature).toString("base64url")}`;
}

export async function withAccessAssertion(request) {
  const host = new URL(request.url).hostname;
  if (host !== "dev.muffindata.online" && host !== "staging.muffindata.online") return request;
  const headers = new Headers(request.headers);
  headers.set("cf-access-jwt-assertion", await token());
  return new Request(request, { headers });
}

export function accessFetch(outbound) {
  return async (input, init) => {
    if (String(input) === issuer + "/cdn-cgi/access/certs") {
      return Response.json({ keys: [{ ...jwk, alg: "RS256", kid: "synthetic-env-key" }] });
    }
    return outbound(input, init);
  };
}
