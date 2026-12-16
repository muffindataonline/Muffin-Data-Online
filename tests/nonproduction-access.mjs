import assert from "node:assert/strict";
import { test } from "node:test";
import { authorizeNonProductionRequest, guardNonProductionRequest } from "../worker/nonproduction-access.js";

const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const keyPair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
const jwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const issuer = "https://synthetic.cloudflareaccess.com";
const audience = "nonproduction-test-audience";
const email = "operator@example.test";
const env = { APP_ENV: "staging", NONPROD_ACCESS_ISSUER: issuer, NONPROD_ACCESS_AUDIENCE: audience, NONPROD_ACCESS_EMAILS: email };

async function makeToken({ alg = "RS256", claims = {}, kid = "test-key", signingKey = keyPair.privateKey } = {}) {
  const header = part({ alg, kid });
  const payload = part({ iss: issuer, aud: [audience], sub: "synthetic-operator", email, exp: Math.floor(Date.now() / 1000) + 120, ...claims });
  const input = `${header}.${payload}`;
  const signature = await crypto.subtle.sign(algorithm, signingKey, Buffer.from(input));
  return `${input}.${Buffer.from(signature).toString("base64url")}`;
}

function request(token) {
  return new Request("https://staging.muffindata.online/", { headers: token ? { "cf-access-jwt-assertion": token } : {} });
}

const fetchKeys = async (url, options) => {
  assert.equal(url, issuer + "/cdn-cgi/access/certs");
  assert.equal(options.redirect, "manual");
  return Response.json({ keys: [{ ...jwk, alg: "RS256", kid: "test-key" }] });
};

test("allows a valid staging Access assertion from the configured operator", async () => {
  assert.equal(await authorizeNonProductionRequest(request(await makeToken()), env, fetchKeys), true);
});

test("development and staging fail closed when any required Access binding is missing", async () => {
  const token = await makeToken();
  for (const appEnv of ["development", "staging"]) for (const key of ["NONPROD_ACCESS_ISSUER", "NONPROD_ACCESS_AUDIENCE", "NONPROD_ACCESS_EMAILS"]) {
    const response = await guardNonProductionRequest(request(token), { ...env, APP_ENV: appEnv, [key]: undefined }, fetchKeys);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("rejects missing, malformed and non-RS256 assertions", async () => {
  assert.equal(await authorizeNonProductionRequest(request(null), env, fetchKeys), false);
  assert.equal(await authorizeNonProductionRequest(request("not.a.jwt"), env, fetchKeys), false);
  assert.equal(await authorizeNonProductionRequest(request(await makeToken({ alg: "HS256" })), env, fetchKeys), false);
});

test("rejects a validly shaped assertion with an invalid signature", async () => {
  const attacker = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
  assert.equal(await authorizeNonProductionRequest(request(await makeToken({ signingKey: attacker.privateKey })), env, fetchKeys), false);
});

test("a warm resolver rejects an unknown key during cooldown and reloads after rotation", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  let calls = 0;
  const rotatedPair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
  const rotatedJwk = await crypto.subtle.exportKey("jwk", rotatedPair.publicKey);
  const rotatedFetch = async (url, options) => {
    assert.equal(url, issuer + "/cdn-cgi/access/certs");
    assert.equal(options.redirect, "manual");
    if (++calls === 1) return fetchKeys(url, options);
    return Response.json({ keys: [{ ...rotatedJwk, alg: "RS256", kid: "rotated-key" }] });
  };
  const valid = (req) => authorizeNonProductionRequest(req, env, rotatedFetch);
  const old = request(await makeToken());
  const rotated = request(await makeToken({ kid: "rotated-key", signingKey: rotatedPair.privateKey }));
  assert.equal(await valid(old), true);
  assert.equal(await valid(rotated), false);
  assert.equal(calls, 1);
  t.mock.timers.tick(5001);
  assert.equal(await valid(rotated), true);
  assert.equal(await valid(old), false);
  assert.equal(calls, 2);
});

test("rejects wrong issuer, audience, identity, not-before and expired claims", async () => {
  for (const claims of [
    { iss: "https://wrong.cloudflareaccess.com" }, { aud: ["wrong-audience"] },
    { email: "other@example.test" }, { exp: Math.floor(Date.now() / 1000) - 1 },
    { nbf: Math.floor(Date.now() / 1000) + 120 },
  ]) assert.equal(await authorizeNonProductionRequest(request(await makeToken({ claims })), env, fetchKeys), false);
});

test("key-fetch failures and missing signing keys deny access", async () => {
  const token = await makeToken();
  assert.equal(await authorizeNonProductionRequest(request(token), env, async () => { throw new Error("synthetic fetch failure"); }), false);
  assert.equal(await authorizeNonProductionRequest(request(token), env, async () => Response.json({ keys: [] })), false);
});

test("missing or mismatched environment cannot exempt staging from Access", async () => {
  assert.equal(await authorizeNonProductionRequest(new Request("http://localhost/"), {}), true);
  for (const APP_ENV of [undefined, "invalid", "production"]) {
    assert.equal(await authorizeNonProductionRequest(request(null), { APP_ENV }), false);
  }
});

test("public production hosts do not fetch Access keys", async () => {
  for (const host of ["www.muffindata.online", "muffindata.online"]) {
    assert.equal(await authorizeNonProductionRequest(new Request("https://" + host), { APP_ENV: "production" }, async () => { throw new Error("must not fetch"); }), true);
  }
});
