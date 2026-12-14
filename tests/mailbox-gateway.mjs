import assert from "node:assert/strict";
import { test } from "node:test";
import { createMailboxGateway } from "../worker/mailbox-gateway.js";

const env = {
  MAILBOX_GATEWAY_ENABLED: "true",
  MAILBOX_GATEWAY_ORIGIN: "https://reader.example.test",
  MAILBOX_ACCESS_ISSUER: "https://example.cloudflareaccess.com",
  MAILBOX_ACCESS_AUDIENCE: "test-reader-audience",
  MAILBOX_ACCESS_READER: "reader@example.test",
  HOSTINGER_MAILBOX_RESOURCE_ID: "synthetic-mailbox",
  HOSTINGER_AGENTIC_MAIL_API_TOKEN: "synthetic-fixture",
};
const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const keys = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
const jwk = await crypto.subtle.exportKey("jwk", keys.publicKey);
const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
async function token(overrides = {}) {
  const claims = {
    iss: env.MAILBOX_ACCESS_ISSUER, aud: [env.MAILBOX_ACCESS_AUDIENCE], sub: "synthetic-user",
    email: env.MAILBOX_ACCESS_READER, exp: Math.floor(Date.now() / 1000) + 60, ...overrides,
  };
  const signed = part({ alg: "RS256", kid: "test" }) + "." + part(claims);
  const signature = await crypto.subtle.sign(algorithm, keys.privateKey, Buffer.from(signed));
  return signed + "." + Buffer.from(signature).toString("base64url");
}
const valid = await token();
const call = (name, args) => ({ method: "tools/call", params: { name, arguments: args } });
const inbox = { folder: "INBOX" };
const mocks = (mailboxes = [{ resourceId: env.HOSTINGER_MAILBOX_RESOURCE_ID, address: "hello@muffindata.online" }]) => {
  const requests = [];
  const gateway = createMailboxGateway((target, options) => {
    assert.equal(new URL(target).origin, "https://api.mail.hostinger.com");
    assert.equal(options.method, "GET");
    assert.equal(options.redirect, "manual");
    requests.push(target);
    if (target.endsWith("/me")) return Response.json({ data: { mailboxes } });
    if (target.endsWith("/42/text")) return Response.json({ data: { text: "Synthetic message", html: "<p>Excluded</p>" } });
    assert.match(target, /\/folders\/INBOX(?:\.Sent)?\/messages\?page=1&perPage=20&sort=-uid$/);
    return Response.json({ data: [{ path: target.includes("INBOX.Sent") ? "INBOX.Sent" : "INBOX", uid: 42, subject: "Synthetic" }] });
  }, () => Response.json({ keys: [{ ...jwk, alg: "RS256", kid: "test" }] }));
  function invoke(message, assertion = valid, { path = "/mcp", method = "POST", runtime = env } = {}) {
    const headers = { "content-type": "application/json" };
    if (assertion) headers["cf-access-jwt-assertion"] = assertion;
    return gateway.fetch(new Request(env.MAILBOX_GATEWAY_ORIGIN + path, { method, headers,
      body: method === "POST" ? JSON.stringify({ jsonrpc: "2.0", id: 1, ...message }) : undefined }), runtime);
  }
  return { requests, invoke };
};

test("advertises only two read tools without touching the provider", async () => {
  const { requests, invoke } = mocks();
  const init = await (await invoke({ method: "initialize", params: { protocolVersion: "2025-06-18" } })).json();
  assert.equal(init.result.protocolVersion, "2025-06-18");
  const list = await (await invoke({ method: "tools/list" })).json();
  assert.deepEqual(list.result.tools.map(({ name }) => name), ["list_mailbox_messages", "read_mailbox_message"]);
  assert.ok(list.result.tools.every((tool) => tool.annotations.readOnlyHint));
  assert.equal(requests.length, 0);
});

test("lists and reads Inbox and Sent with GET only", async () => {
  const { requests, invoke } = mocks();
  for (const folder of ["INBOX", "INBOX.Sent"]) {
    const list = await (await invoke(call("list_mailbox_messages", { folder }))).json();
    assert.equal(JSON.parse(list.result.content[0].text).messages[0].uid, 42);
    const read = await (await invoke(call("read_mailbox_message", { folder, uid: 42 }))).json();
    assert.deepEqual(JSON.parse(read.result.content[0].text), { folder, uid: 42, text: "Synthetic message", truncated: false });
  }
  assert.equal(requests.length, 8);
});

test("rejects send, reply, forward, and argument or route overrides before any provider request", async () => {
  const { requests, invoke } = mocks();
  for (const name of ["send", "reply", "forward", "send_email", "reply_email", "forward_email"]) {
    assert.equal((await (await invoke(call(name, inbox))).json()).error.code, -32602);
  }
  for (const path of ["/send", "/reply", "/forward", "/mcp?method=send"]) {
    assert.equal((await invoke({}, valid, { path })).status, 404);
  }
  assert.equal((await (await invoke(call("read_mailbox_message", { ...inbox, uid: 42, method: "POST" }))).json()).error.code, -32602);
  assert.equal((await (await invoke(call("list_mailbox_messages", { folder: "../send" }))).json()).error.code, -32602);
  assert.equal(requests.length, 0);
});

test("rejects missing, forged, expired and wrong-audience or wrong-user credentials", async () => {
  const { requests, invoke } = mocks();
  const [header, claim] = valid.split(".");
  for (const assertion of [null, header + "." + claim + ".bad",
    await token({ exp: 1 }), await token({ aud: ["dispatch-audience"] }), await token({ email: "other@example.test" })]) {
    assert.equal((await invoke(call("list_mailbox_messages", inbox), assertion)).status, 401);
  }
  assert.equal(requests.length, 0);
});

test("disabled configuration and mismatched provider mailbox fail closed", async () => {
  const { requests, invoke } = mocks([{ resourceId: env.HOSTINGER_MAILBOX_RESOURCE_ID, address: "other@example.test" }]);
  assert.equal((await invoke({}, valid, { runtime: { ...env, MAILBOX_GATEWAY_ENABLED: "false" } })).status, 404);
  const response = await (await invoke(call("list_mailbox_messages", inbox))).json();
  assert.equal(response.error.message, "Mailbox unavailable");
  assert.equal(requests.length, 1);
  assert.ok(requests[0].endsWith("/me"));
});

test("two exact readers retain read access and malformed lists grant none", async () => {
  const { requests, invoke } = mocks();
  const runtime = { ...env, MAILBOX_ACCESS_READER: "Reader@example.test, delegate@example.test" };
  const delegate = await token({ email: "Delegate@example.test" });
  for (const caller of [valid, delegate]) {
    for (const folder of ["INBOX", "INBOX.Sent"]) {
      const response = await invoke(call("list_mailbox_messages", { folder }), caller, { runtime });
      assert.ok((await response.json()).result);
    }
  }
  const before = requests.length;
  const outsider = await token({ email: "otherdelegate@example.test" });
  assert.equal((await invoke({}, outsider, { runtime })).status, 401);
  for (const bad of ["reader@example.test,", "reader@example.test,*@example.test", true]) {
    assert.equal((await invoke({}, valid, { runtime: { ...env, MAILBOX_ACCESS_READER: bad } })).status, 401);
  }
  assert.equal(requests.length, before);
});
