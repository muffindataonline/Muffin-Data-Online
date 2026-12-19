import "./probe-recovery.mjs";
import "./phase7-smoke.mjs";
import { probeClient, preflightAccess, smoke } from "../scripts/ci/access-probe.mjs";
import { preflight, verifyRollback } from "../scripts/ci/probe-bindings.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import identity from "../shared/business-identity.json" with { type: "json" };
import assert from "node:assert/strict";
import { test, before, after } from "node:test";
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
  const payload = part({ type: "app", iss: issuer, aud: [audience], sub: "synthetic-operator", email, exp: Math.floor(Date.now() / 1000) + 120, ...claims });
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

const clientId = "a".repeat(32) + ".access";
const machineAud = "b".repeat(64);
const objectID = "8".repeat(64);
const machine = { ...env, NONPROD_PROBE_OBJECT_ID:objectID, NONPROD_PROBE_CLIENT_ID: clientId, NONPROD_PROBE_AUDIENCE: machineAud,
  NONPROD_PROBE_KEY: "f".repeat(64), CF_ACCESS_CLIENT_ID: clientId, CF_ACCESS_CLIENT_SECRET: "synthetic-test-secret" };
let coordinator;
before(async () => {
  const {createRequire} = await import("node:module");
  const load = createRequire(createRequire(import.meta.url).resolve("wrangler"));
  const {Miniflare, convertV4MiniflareOptions} = load("miniflare");
  const {build} = load("esbuild");
  const bundle = await build({
    stdin:{resolveDir:process.cwd(),contents:`
      import { ProbeNonces as RealCoordinator } from "./worker/probe-nonces.js";
      export class ProbeNonces extends RealCoordinator {
        async fixture() {
          const sql = this.ctx.storage.sql;
          sql.exec("DELETE FROM claims");
          sql.exec("INSERT INTO claims VALUES ('expired', 1)");
          await this.alarm();
          const pruned = sql.exec("SELECT count(*) AS n FROM claims").one().n;
          this.ctx.storage.transactionSync(()=>{
            for(let i=0;i<256;i++) sql.exec("INSERT INTO claims VALUES (?,?)",String(i),Math.floor(Date.now()/1000)+40);
          });
          return pruned;
        }
      }
      export default { async fetch(req, env) {
        const [name, args] = await req.json();
        const stub = env.COORD.get(env.COORD.idFromName(name));
        if (name==="capacity" && !args.length) return Response.json(await stub.fixture());
        return Response.json(await stub.claim(...args));
      }};
    `},bundle:true,format:"esm",write:false,external:["cloudflare:workers"]
  });
  coordinator = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:bundle.outputFiles[0].text, compatibilityDate:"2025-09-01",
    durableObjects:{ COORD:{className:"ProbeNonces",useSQLite:true} },
    bindings:{PROBE_ENV:"staging"},
  }));
  await coordinator.ready;
  machine.PROBE_NONCES = {
    idFromName:name=>objectID,
    get:name=>({async claim(...args) {
      const response = await coordinator.dispatchFetch("https://fixture.invalid/", {
        method:"POST", body:JSON.stringify([name,args])
      });
      return response.json();
    }})
  };
});
after(async () => coordinator?.dispose());
const service = { type: "app", common_name: clientId, aud: [machineAud], email: undefined, sub: "" };
const base = "https://staging.muffindata.online";
const synthetic = probeClient("staging", machine, (url, opts) => new Request(url, opts));
async function signed(claims = {}, path = "/api/health") {
  const req = await synthetic.get(base + path);
  req.headers.set("cf-access-jwt-assertion", await makeToken({ claims: { ...service, ...claims } }));
  return req;
}
const allowed = (req, config = machine) => authorizeNonProductionRequest(req, config, fetchKeys);

test("founder with path app audience is restricted to probe GETs", async () => {
  const jwt = await makeToken({claims:{aud:[machineAud]}});
  const check = (path, method="GET", extra={}, token=jwt) => allowed(new Request(base+path,
    {method, headers:{"cf-access-jwt-assertion":token,...extra}}));
  assert.equal(await check("/api/health"), true);
  assert.equal(await check("/release.json"), true);
  assert.equal(await check("/"), false);
  assert.equal(await check("/api/health","POST"), false);
  assert.equal(await check("/api/health","GET",{"x-muffin-probe":"bad"}), false);
  assert.equal(await check("/api/health","GET",{},await makeToken({claims:{aud:[machineAud],email:"other@example.test"}})),false);
});

test("service JWT plus proof allows one GET and rejects concurrent replay", async () => {
  const req = await signed();
  assert.deepEqual((await Promise.all([allowed(req), allowed(req.clone())])).sort(), [false, true]);
  assert.equal(await allowed(await signed({}, "/release.json")), true);
});
test("revoked client, wrong audience, expired service, mixed human identity or missing proof deny", async () => {
  for (const claims of [{ common_name: "revoked" }, { aud: [audience] }, { aud: [machineAud, audience] },
      { email }, { sub: "user" }, { exp: 0 }, { type: "org" }]) assert.equal(await allowed(await signed(claims)), false);
  const req = await signed();
  for (const field of ["NONPROD_PROBE_CLIENT_ID","NONPROD_PROBE_KEY","NONPROD_PROBE_AUDIENCE"]) {
    assert.equal(await allowed(req, { ...machine, [field]: undefined }), false);
  }
  assert.equal(await allowed(req, { ...machine, NONPROD_PROBE_CLIENT_ID: "c".repeat(32)+".access" }), false);
  req.headers.delete("x-muffin-probe");
  assert.equal(await allowed(req), false);
});
test("service tokens cannot authorize mutations, alternate hosts, customer routes or query overrides", async () => {
  const {headers} = await signed();
  for (const url of ["https://preview.workers.dev/api/health","https://dev.muffindata.online/api/health",
      "http://staging.muffindata.online/api/health", base+":8443/api/health", base+"/api/health?send=1",
      base+"/api/submissions/contact", base+"/internal/workflow/outreach/dispatch", base+"/admin",base+"/release.json"]) {
    assert.equal(await allowed(new Request(url,{headers})), false);
  }
  assert.equal(await allowed(new Request(base+"/api/health",{method:"POST",headers})), false);
  await assert.rejects(synthetic.get("https://www.muffindata.online/api/health"));
  assert.throws(() => probeClient("production",machine));
});
test("anonymous or stale proof fails before read access", async t => {
  t.mock.timers.enable({apis:["Date"],now:Date.now()});
  const req = await signed();
  const forged = req.clone();
  forged.headers.delete("cf-access-jwt-assertion");
  assert.equal(await allowed(forged), false);
  t.mock.timers.tick(31000);
  assert.equal(await allowed(req), false);
});
test("smoke checks issue exactly two isolated GETs and stop on redirect or stale release", async () => {
  const tree = "d".repeat(40);
  for (const stage of ["staging","development"]) {
    const seen = [];
    const host = stage === "staging" ? base : "https://dev.muffindata.online";
    await smoke(stage,tree,machine,async (url,init) => {
      assert.equal(init.method,"GET");
      assert.equal(init.body, undefined);
      assert.equal(init.redirect,"manual");
      seen.push(url);
      return Response.json({app:"muffin-data",commit:"b".repeat(40),tree,ok:true,service:"muffin-data"},{headers:{"x-muffindata-env":stage,"x-robots-tag":"noindex"}});
    });
    assert.deepEqual(seen,[host+"/release.json",host+"/api/health"]);
  }
  await assert.rejects(smoke("staging",tree,machine,async()=>new Response(null,{status:302})));
  await assert.rejects(smoke("staging",tree,machine,async()=>Response.json({tree:"wrong"},{headers:{"x-muffindata-env":"staging","x-robots-tag":"noindex"}})));
});
test("workflow and direct deploy both require pre-deployment Access preflight", () => {
  for (const [file,environment,pin] of [
    [".github/workflows/development.yml","development","DEVELOPMENT_ACCESS_AUDIENCE_SHA256"],
    [".github/workflows/staging.yml","staging","STAGING_ACCESS_AUDIENCE_SHA256"],
  ]) {
    const workflow=readFileSync(new URL("../"+file,import.meta.url),"utf8");
    const gate=workflow.indexOf("access-probe.mjs preflight "+environment);
    const deploy=workflow.indexOf("run: bash scripts/ci/deploy.sh "+environment);
    assert.ok(gate>=0 && deploy>gate);
    assert.ok(workflow.includes(pin+": ${{ vars."+pin+" }}"));
    assert.ok(workflow.includes((pin==="DEVELOPMENT_ACCESS_AUDIENCE_SHA256"?"STAGING_ACCESS_AUDIENCE_SHA256":"DEVELOPMENT_ACCESS_AUDIENCE_SHA256")+": ${{ vars."));
  }
  const deployScript=readFileSync(new URL("../scripts/ci/deploy.sh",import.meta.url),"utf8");
  const gate=deployScript.indexOf("access-probe.mjs preflight");
  const deploy=deployScript.indexOf('W deploy .release/worker/index.js');
  assert.ok(gate>=0 && deploy>gate);
});

const denial = () => new Response(null,{status:401,headers:{"x-muffin-probe-denied":"1"}});
test("authenticated preflight requires bad MAC denial, success and timely replay denial on health only", async () => {
  for (const environment of ["development","staging"]) {
    const seen=[];
    const host=environment==="staging"?"https://staging.muffindata.online":"https://dev.muffindata.online";
    assert.equal(await preflightAccess(environment,machine,async(url,init)=>{
      seen.push({url,init});
      assert.equal(init.method,"GET");
      assert.equal(init.body,undefined);
      assert.equal(init.redirect,"manual");
      assert.equal(new URL(url).pathname,"/api/health");
      assert.equal(init.headers["CF-Access-Client-Id"],clientId);
      assert.equal(init.headers["CF-Access-Client-Secret"],machine.CF_ACCESS_CLIENT_SECRET);
      assert.match(init.headers["x-muffin-probe"],/^\d+\.[a-f0-9]{32}\.[a-f0-9]{64}$/);
      if (seen.length !== 2) return denial();
      return Response.json({ok:true,service:"muffin-data",time:new Date().toISOString()},
        {headers:{"x-muffindata-env":environment,"x-robots-tag":"noindex","content-type":"application/json"}});
    }),true);
    assert.equal(seen.length,3);
    const proofs=seen.map(x=>x.init.headers["x-muffin-probe"]);
    assert.ok(proofs[0] !== proofs[1] && proofs[1] === proofs[2]);
    assert.equal(seen[0].url,host+"/api/health");
  }
});

test("missing or malformed Access credentials fail before any request", async () => {
  for (const patch of [
    {CF_ACCESS_CLIENT_ID:undefined},{CF_ACCESS_CLIENT_ID:"invalid"},
    {CF_ACCESS_CLIENT_SECRET:undefined},{CF_ACCESS_CLIENT_SECRET:""},
    {NONPROD_PROBE_KEY:undefined},{NONPROD_PROBE_KEY:"not-a-key"},
  ]) {
    let called=false;
    await assert.rejects(preflightAccess("development",{...machine,...patch},async()=>{called=true;return new Response();}));
    assert.equal(called,false);
  }
});

test("expired or revoked credentials, unexpected HTTP results and response bodies fail closed", async () => {
  const good={ok:true,service:"muffin-data",time:new Date().toISOString()};
  for (const response of [
    new Response("denied",{status:401}),
    new Response("denied",{status:403}),
    new Response(null,{status:302,headers:{location:"https://login.cloudflareaccess.com/"} }),
    new Response("unavailable",{status:503}),
    Response.json({ok:true,service:"muffin-data",time:good.time,extra:"unexpected"},
      {headers:{"x-muffindata-env":"development","x-robots-tag":"noindex"}}),
    Response.json({ok:true,service:"other",time:good.time},
      {headers:{"x-muffindata-env":"development","x-robots-tag":"noindex"}}),
    Response.json(good,{headers:{"x-muffindata-env":"staging","x-robots-tag":"noindex"}}),
    new Response("not-json",{status:200,headers:{"content-type":"text/html","x-muffindata-env":"development","x-robots-tag":"noindex"}}),
  ]) {
    let count=0;
    await assert.rejects(preflightAccess("development",machine,async()=>++count===1?denial():response));
  }
});

test("preflight never targets submission, dispatch, CRM or calendar operations", async () => {
  const seen=[];
  await preflightAccess("staging",machine,async(url,init)=>{
    seen.push([url,init.method]);
    if (seen.length !== 2) return denial();
    return Response.json({ok:true,service:"muffin-data",time:new Date().toISOString()},
      {headers:{"x-muffindata-env":"staging","x-robots-tag":"noindex"}});
  });
  assert.deepEqual(seen,Array(3).fill(["https://staging.muffindata.online/api/health","GET"]));
});

test("deployment preflight pins environment, account, D1, audience, identity, disabled flags and secret types", async () => {
  const cfg = {...machine,CLOUDFLARE_ACCOUNT_ID:identity.cloudflareAccountId,CLOUDFLARE_API_TOKEN:"fixture",
    PROBE_TARGET:"staging",EXPECTED_PROBE_OBJECT_ID:objectID,EXPECTED_ACCESS_EMAIL:email,EXPECTED_PROBE_AUD:machineAud,
    DEVELOPMENT_ACCESS_AUDIENCE_SHA256:createHash("sha256").update("other-development-test-audience").digest("hex"),
    SHARED_FOUNDER_AUDIENCE_SHA256:createHash("sha256").update(audience).digest("hex"),
    STAGING_ACCESS_AUDIENCE_SHA256:createHash("sha256").update(machineAud).digest("hex")};
  const values = {APP_ENV:"staging",OUTREACH_SENDING_ENABLED:"false",OUTREACH_GOVERNANCE_ENABLED:"false",
    NONPROD_PROBE_OBJECT_ID:objectID, PRIVATE_DISPATCH_ENABLED:"false", PRIVATE_DISPATCH_MODE:"disabled", NONPROD_ACCESS_EMAILS:email,
    NONPROD_ACCESS_ISSUER:"https://white-sun-f5cf.cloudflareaccess.com",NONPROD_ACCESS_AUDIENCE:audience,
    NONPROD_PROBE_AUDIENCE:machineAud,NONPROD_PROBE_CLIENT_ID:clientId};
  const bindings = Object.entries(values).map(([name,text])=>({name,text,type:"plain_text"}));
  bindings.push({type:"durable_object_namespace",name:"PROBE_NONCES",class_name:"ProbeNonces",
    script_name:"muffin-data-probe-nonces-staging"});
  bindings.push({type:"d1",name:"DB",id:"ebf9714c-3ebc-4807-96fb-35c7fbf13ce7"},
    {type:"secret_text",name:"NONPROD_PROBE_KEY"},{type:"secret_text",name:"OUTREACH_STAGING_SIGNING_KEY"});
  const run = (list,c=cfg) => preflight("staging",c,async(url,init)=>{
    assert.equal(init.method,"GET");
    assert.ok(url.endsWith("/muffin-data-staging/settings"));
    return Response.json({success:true,result:{bindings:list}});
  });
  await run(bindings);
  for (const pin of [undefined, cfg.STAGING_ACCESS_AUDIENCE_SHA256, "1".repeat(64)])
    await assert.rejects(run(bindings, {...cfg, SHARED_FOUNDER_AUDIENCE_SHA256:pin}));
  await assert.rejects(run(bindings, {...cfg, STAGING_ACCESS_AUDIENCE_SHA256:"3".repeat(64)}));
  await assert.rejects(preflight("staging",{...cfg,DEVELOPMENT_ACCESS_AUDIENCE_SHA256:cfg.STAGING_ACCESS_AUDIENCE_SHA256},
    async()=>Response.json({success:true,result:{bindings}})));
  for(const pin of [undefined,"bad", "0".repeat(64)]) {
    await assert.rejects(preflight("staging",{...cfg,STAGING_ACCESS_AUDIENCE_SHA256:pin},async()=>Response.json({success:true,result:{bindings}})));
  }
  await assert.rejects(preflight("staging",{...cfg,DEVELOPMENT_ACCESS_AUDIENCE_SHA256:cfg.STAGING_ACCESS_AUDIENCE_SHA256,
    STAGING_ACCESS_AUDIENCE_SHA256:undefined},async()=>Response.json({success:true,result:{bindings}})));
  const devAudience="c".repeat(64);
  const devBindings=bindings.map(b=>{
    if(b.name==="APP_ENV") return {...b,text:"development"};
    if(b.name==="NONPROD_PROBE_AUDIENCE") return {...b,text:devAudience};
    if(b.type==="d1") return {...b,id:"2807f35d-243a-4e3d-b32f-c879310dbd8b"};
    if(b.type==="durable_object_namespace") return {...b,script_name:"muffin-data-probe-nonces-development"};
    return b;
  });
  const devCfg={...cfg,EXPECTED_PROBE_AUD:devAudience,PROBE_TARGET:"development",DEVELOPMENT_ACCESS_AUDIENCE_SHA256:createHash("sha256").update(devAudience).digest("hex"),
    STAGING_ACCESS_AUDIENCE_SHA256:cfg.STAGING_ACCESS_AUDIENCE_SHA256};
  await preflight("development",devCfg,async(url,init)=>{
    assert.equal(init.method,"GET");
    assert.ok(url.endsWith("/muffin-data-dev/settings"));
    return Response.json({success:true,result:{bindings:devBindings}});
  });
  const readDevelopmentBindings = async () => Response.json({success:true,result:{bindings:devBindings}});
  await preflight("development",{...devCfg,STAGING_ACCESS_AUDIENCE_SHA256:""},readDevelopmentBindings);
  for (const stagingPin of ["invalid",devCfg.DEVELOPMENT_ACCESS_AUDIENCE_SHA256,devCfg.SHARED_FOUNDER_AUDIENCE_SHA256]) {
    await assert.rejects(preflight("development",{...devCfg,STAGING_ACCESS_AUDIENCE_SHA256:stagingPin},readDevelopmentBindings));
  }
  await assert.rejects(preflight("development",{...devCfg,STAGING_ACCESS_AUDIENCE_SHA256:"",DEVELOPMENT_ACCESS_AUDIENCE_SHA256:devCfg.SHARED_FOUNDER_AUDIENCE_SHA256},readDevelopmentBindings));
  await assert.rejects(preflight("development",{...devCfg,
    DEVELOPMENT_ACCESS_AUDIENCE_SHA256:cfg.STAGING_ACCESS_AUDIENCE_SHA256},async()=>Response.json({success:true,result:{bindings:devBindings}})));
  await assert.rejects(preflight("staging",cfg,async()=>Response.json({success:"false",result:{bindings}}),
    createHash("sha256").update(audience).digest("hex")));
  for(const name of ["OUTREACH_ADAPTER_ENABLED","OUTREACH_ADAPTER_READ_ENABLED","MONITOR_ENABLED","DISPATCH_ENABLED"]) {
    const flag={name,type:"plain_text",text:"false"};
    await run([...bindings,flag]);
    for(const bad of [{...flag,text:"true"},{...flag,type:"secret_text"},{...flag,text:""}])
      await assert.rejects(run([...bindings,bad]));
  }
  await assert.rejects(run(bindings,{...cfg,EXPECTED_PROBE_OBJECT_ID:"7".repeat(64)}));
  await assert.rejects(run(bindings.map(b=>b.name==="PROBE_NONCES"?{...b,script_name:"muffin-data-probe-nonces-development"}:b)));
  for (const name of ["CF_ACCESS_CLIENT_SECRET","OUTREACH_TRANSPORT_KEY","HOSTINGER_MAILBOX_RESOURCE_ID"]) {
    await assert.rejects(run([...bindings,{name,type:"secret_text"}]));
  }
  for (const b of bindings) await assert.rejects(run(bindings.filter(item=>item!==b)));
  await assert.rejects(run([...bindings,{type:"d1",name:"OTHER"}]));
  await assert.rejects(run(bindings,{...cfg,PROBE_TARGET:"development"}));
  await assert.rejects(run(bindings,{...cfg,CLOUDFLARE_ACCOUNT_ID:"wrong"}));
  await assert.rejects(run(bindings.map(b=>b.name==="DB"?{...b,id:"wrong"}:b)));
  await assert.rejects(run(bindings.map(b=>b.name==="PRIVATE_DISPATCH_ENABLED"?{...b,text:"true"}:b)));
});
test("deployment requires rollback evidence and contains no automatic schema changes or submission writes", () => {
  const script = file => readFileSync(new URL("../scripts/ci/"+file,import.meta.url),"utf8");
  const deploy = script("deploy.sh");
  assert.doesNotMatch(deploy,/migrations (list|apply)|d1 execute/);
  assert.match(deploy,/Missing rollback version[\s\S]*W deploy /);
  assert.match(deploy,/--keep-vars/);
  assert.doesNotMatch(script("verify-deployment-schema.mjs"),/\{ batch \}|INSERT INTO|CREATE TRIGGER|ALTER TABLE/);
  assert.doesNotMatch(script("smoke-test.sh")+script("verify-staging-dispatch.sh"),/api\/submissions|-X POST|--data|W deploy /);
});

test("deployment schema inspection sends only SELECTs and stops on wrong identity, drift or nonzero writes", async () => {
  const {spawnSync} = await import("node:child_process");
  for (const target of ["development", "staging", "production"]) {
    for (const scenario of ["wrong-id","drift","write","history"]) {
      const code = `
        import {readdirSync} from "node:fs";
        process.argv = ["node","scripts/ci/verify-deployment-schema.mjs","${target}"];
        const name = {development:"muffin-data-db-dev",staging:"muffin-data-db-staging",production:"muffin-data-db"}[process.argv[2]];
        const mode = "${scenario}";
        globalThis.fetch = async (url, opts) => {
          if (opts.method === "GET") return Response.json({success:true,result:{name, uuid:mode==="wrong-id"?"wrong":url.split("/").pop()}});
          const sql = JSON.parse(opts.body).sql;
          if (!sql.startsWith("SELECT ") || /;./s.test(sql.trim())) process.exit(5);
          console.log("select-only");
          const results = sql.includes("d1_migrations") && mode!=="drift"
            ? readdirSync("migrations").filter(n=>n.endsWith(".sql")).sort().map(name=>({name})) : [];
          return Response.json({success:true,result:[{success:true,results,meta:{changes:0,rows_written:mode==="write"?1:0}}]});
        };
        await import("./scripts/ci/verify-deployment-schema.mjs");
      `;
      const result = spawnSync(process.execPath, ["--input-type=module","-e",code], {
        encoding:"utf8", env:{PATH:process.env.PATH, SystemRoot:process.env.SystemRoot || "", CLOUDFLARE_ACCOUNT_ID:identity.cloudflareAccountId,CLOUDFLARE_API_TOKEN:"synthetic"}
      });
      const expected = scenario==="wrong-id"?0:scenario==="history" && target!=="production"?2:1;
      assert.equal(result.stdout.split("select-only").length-1,expected,target+" "+scenario);
      assert.equal(result.status,target==="production" && scenario==="history"?0:1);
    }
  }
});

test("rollback requires explicit nonproduction version and tree plus authenticated postcheck", () => {
  const workflow = readFileSync(new URL("../.github/workflows/rollback.yml", import.meta.url),"utf8");
  assert.match(workflow,/probe-bindings\.mjs[\s\S]*VERSION_ID" =~ [^\n]+PREVIOUS_TREE" =~ [^\n]+exit 1[\s\S]*wrangler rollback [\s\S]*versions \| length == 1[\s\S]*access-probe\.mjs/);
  assert.doesNotMatch(workflow,/\|\| echo/);
});

test("rejects non-application assertions and configuration with malformed machine audience", async () => {
  for (const type of [undefined, "org", "service"]) {
    assert.equal(await allowed(request(await makeToken({claims:{type}}))), false);
    assert.equal(await allowed(await signed({type})), false);
  }
  assert.equal(await allowed(await signed({aud:["bad"]}), {...machine,NONPROD_PROBE_AUDIENCE:"bad"}),false);
  assert.equal(await allowed(await signed({service_token_id:"other.access"})),false);
  assert.equal(await allowed(await signed({service_token_id:clientId})),true);
});

test("separate verifier isolates share atomic replay claims and reject old key proofs", async () => {
  const second = await import("../worker/nonproduction-access.js?isolated-copy");
  const proof = await signed();
  assert.equal(await allowed(proof),true);
  assert.equal(await second.authorizeNonProductionRequest(proof.clone(), machine, fetchKeys),false);
  const concurrent = await signed();
  const results = await Promise.all(Array.from({length:10},(_,i) => i%2
    ? second.authorizeNonProductionRequest(concurrent.clone(),machine,fetchKeys)
    : allowed(concurrent.clone())));
  assert.equal(results.filter(Boolean).length,1);
  const old = await signed();
  assert.equal(await allowed(old,{...machine,NONPROD_PROBE_KEY:"e".repeat(64)}),false);
});

test("disposable D1 validates full schema, consent guards, mail trigger drift and migration history", async () => {
  const {createRequire} = await import("node:module");
  const {readdirSync} = await import("node:fs");
  const {unstable_splitSqlQuery} = await import("wrangler");
  const {verifySchema} = await import("../scripts/ci/verify-deployment-schema.mjs");
  const {planGovernanceRepair} = await import("../repairs/plan-governance-schema-repair.mjs");
  const {canonicalSchema} = await import("../scripts/compare-d1-schema-0005-0006.mjs");
  const {Miniflare,convertV4MiniflareOptions} = createRequire(createRequire(import.meta.url).resolve("wrangler"))("miniflare");
  const runtime = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:"export default { fetch() {return new Response(null,{status:403})} }",
    d1Databases:{DB:"disposable-schema-test"}, compatibilityDate:"2025-09-01"
  }));
  try {
    const db = await runtime.getD1Database("DB");
    const read = async sql => {
      assert.match(sql,/^SELECT /i);
      const {results,meta} = await db.prepare(sql).all();
      assert.equal(meta.rows_written,0);
      assert.equal(meta.changes,0);
      return results;
    };
    const check = () => verifySchema("staging",read);
    await assert.rejects(check(),/d1_migrations/);
    await db.prepare("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, name TEXT UNIQUE)").run();
    const dir = new URL("../migrations/",import.meta.url);
    for (const name of readdirSync(dir).filter(n=>n.endsWith(".sql")).sort()) {
      const statements = unstable_splitSqlQuery(readFileSync(new URL(name,dir),"utf8"));
      await db.batch([...statements.map(sql=>db.prepare(sql)),db.prepare("INSERT INTO d1_migrations(name) VALUES (?)").bind(name)]);
    }
    await assert.rejects(check(),/schema repair/);
    for (const sql of planGovernanceRepair(canonicalSchema()).statements) await db.prepare(sql).run();
    await check();
    await verifySchema("development",read);
    await db.prepare("DROP TRIGGER hostinger_reply_holds_cold_reservations").run();
    await assert.rejects(check(),/Mail safety trigger drift/);
    await db.prepare("CREATE TRIGGER hostinger_reply_holds_cold_reservations BEFORE INSERT ON outreach_ledger BEGIN SELECT 1; END").run();
    await assert.rejects(check(),/Mail safety trigger drift/);
    await db.prepare("DELETE FROM d1_migrations WHERE id=1").run();
    await assert.rejects(check(),/Migration history/);
  } finally { await runtime.dispose(); }
});

test("legacy and mismatched rollback pins fail before Wrangler runs", () => {
  const version = "01234567-1234-1234-1234-000000000000";
  const tree = "c".repeat(40);
  const pin = "probe-v4:staging:"+version+":"+tree;
  verifyRollback("staging",version,tree,pin);
  for (const value of [undefined,"",...["v1","v2","v3"].map(old=>pin.replace("v4",old)),pin.replace("staging","development"),pin+"0"]) {
    assert.throws(()=>verifyRollback("staging",version,tree,value));
  }
  assert.throws(()=>verifyRollback("staging",version,"f".repeat(40),pin));
  assert.throws(()=>verifyRollback("production",version,tree,pin));
});

test("stacked CI has no deployment environment, secret references or persisted credentials", () => {
  const workflow = readFileSync(new URL("../.github/workflows/access-candidate.yml",import.meta.url),"utf8");
  assert.match(workflow,/pull_request:\s+branches: \[codex\/nonproduction-access-jwt\]/);
  assert.match(workflow,/permissions:\s+contents: read\s+concurrency:/);
  assert.match(workflow,/persist-credentials: false/);
  assert.doesNotMatch(workflow,/pull_request_target|environment:|secrets\b|id-token:|deploy\b|upload-artifact/);
});

test("missing, unavailable, ambiguous or timed-out coordination fails closed with no credential exposure", async () => {
  const req = await signed();
  const ns = claim => ({idFromName:name=>objectID,get:()=>({claim})});
  for (const binding of [undefined, {}, ns(()=>{throw Error("sensitive fixture");}),ns(()=>1),ns(()=>new Promise(()=>{}))]) {
    const denied = await guardNonProductionRequest(req.clone(),{...machine,PROBE_NONCES:binding},fetchKeys);
    assert.equal(denied.status,401);
    assert.equal(await denied.text(),"");
  }
  let captured;
  assert.equal(await allowed(req,{...machine,PROBE_NONCES:ns((...args)=>{captured=args;return false;})}),false);
  assert.equal(captured.length,3);
  assert.equal(captured[0],"staging");
  assert.match(captured[1],/^[a-f0-9]{64}$/);
  assert.ok(Number.isSafeInteger(captured[2]));
  const src = readFileSync(new URL("../worker/probe-nonces.js",import.meta.url),"utf8");
  assert.doesNotMatch(src,/console\.|JWT|signature|email|secret/i);
});

test("coordinator rejects wrong environment, stale or future timestamps and malformed digests",async()=>{
  const stub = machine.PROBE_NONCES.get("test-time");
  const now = Math.floor(Date.now()/1000);
  const digest = "1".repeat(64);
  for (const args of [["development",digest,now],["production",digest,now],["staging",digest,now-31],
      ["staging",digest,now+60],["staging","invalid",now]]) assert.equal(await stub.claim(...args),false);
  assert.equal(await stub.claim("staging",digest,now),true);
  assert.equal(await stub.claim("staging",digest,now),false);
});

test("two workerd verifiers race the same signed proof against one SQLite object",async()=>{
  const {createRequire} = await import("node:module");
  const load = createRequire(createRequire(import.meta.url).resolve("wrangler"));
  const {Miniflare,convertV4MiniflareOptions} = load("miniflare");
  async function bundle(contents) {
    return (await load("esbuild").build({stdin:{resolveDir:process.cwd(),contents},
      bundle:true,format:"esm",external:["cloudflare:workers"],write:false})).outputFiles[0].text;
  }
  const script = await bundle(`
    import {authorizeNonProductionRequest} from "./worker/nonproduction-access.js";
    const keys = async () => Response.json({keys:[${JSON.stringify({...jwk,alg:"RS256",kid:"test-key"})}]});
    export default {async fetch(req,env) {
      return new Response(null,{status:await authorizeNonProductionRequest(req,{...env,NONPROD_PROBE_OBJECT_ID:env.PROBE_NONCES.idFromName("muffin-probes:staging").toString()},keys)?204:401});
    }};
  `);
  const common = {modules:true,compatibilityDate:"2025-09-01"};
  const runtime = new Miniflare(convertV4MiniflareOptions({workers:[
    ...["left","right"].map(name=>({...common,name,script,
      bindings:{...env,NONPROD_PROBE_CLIENT_ID:clientId,NONPROD_PROBE_AUDIENCE:machineAud,NONPROD_PROBE_KEY:machine.NONPROD_PROBE_KEY},
      durableObjects:{PROBE_NONCES:{className:"ProbeNonces",scriptName:"authority",useSQLite:true}}})),
    {...common,name:"authority",bindings:{PROBE_ENV:"staging"},
      durableObjects:{SELF:{className:"ProbeNonces",useSQLite:true}},
      script:await bundle('export {default, ProbeNonces} from "./worker/probe-nonces.js"')}
  ]}));
  try {
    const workers = await Promise.all(["left","right"].map(name=>runtime.getWorker(name)));
    const req = await signed();
    const send = async w=>(await w.fetch(req.url,{headers:Object.fromEntries(req.headers)})).status;
    assert.deepEqual((await Promise.all(workers.map(send))).sort(),[204,401]);
    assert.deepEqual(await Promise.all(workers.map(send)),[401,401]);
  } finally {await runtime.dispose();}
});

test("alarm prunes expired digests and a full coordinator denies without evicting active claims",async()=>{
  const stub = machine.PROBE_NONCES.get("capacity");
  assert.equal(await stub.claim(),0);
  assert.equal(await stub.claim("staging","f".repeat(64),Math.floor(Date.now()/1000)),false);
});

test("missing pin or replacement namespace cannot consume fresh or replayed proofs",async()=>{
  const proof=await signed();
  assert.equal(await allowed(proof),true);
  let called=false;
  const replacement={idFromName:()=>"7".repeat(64),get:()=>{called=true;return {claim:()=>true}}};
  for(const req of [proof.clone(),await signed()]){
    assert.equal(await allowed(req,{...machine,PROBE_NONCES:replacement}),false);
    assert.equal(await allowed(req,{...machine,NONPROD_PROBE_OBJECT_ID:undefined}),false);
  }
  assert.equal(called,false);
});

test("lost reply after an atomic commit cannot be retried, even with the same proof on another verifier",async()=>{
  const proof=await signed();
  let consumed=false;
  const dropped={...machine.PROBE_NONCES,get:id=>({async claim(...args){
    consumed=await machine.PROBE_NONCES.get(id).claim(...args);
    throw Error("synthetic lost response");
  }})};
  assert.equal(await allowed(proof,{...machine,PROBE_NONCES:dropped}),false);
  assert.equal(consumed,true);
  const second=await import("../worker/nonproduction-access.js?after-lost-response");
  assert.equal(await second.authorizeNonProductionRequest(proof.clone(),machine,fetchKeys),false);
});

test("client rotation rejects old proofs even when the HMAC key has not changed",async()=>{
  const proof=await signed();
  assert.equal(await allowed(proof),true);
  const nextId="7".repeat(32)+".access";
  assert.notEqual(nextId,clientId);
  const next={...machine,CF_ACCESS_CLIENT_ID:nextId,NONPROD_PROBE_CLIENT_ID:nextId};
  const jwt=await makeToken({claims:{...service,common_name:nextId}});
  const client=probeClient("staging",next,(url,opts)=>new Request(url,opts));
  const fresh=await client.get(base+"/api/health");
  fresh.headers.set("cf-access-jwt-assertion",jwt);
  const stale=fresh.clone();
  stale.headers.set("x-muffin-probe",proof.headers.get("x-muffin-probe"));
  assert.equal(await allowed(stale,next),false);
  assert.equal(await allowed(fresh,next),true);
});

test("preflight rejects permissive legacy health, edge-only denial and ignored replay",async()=>{
  const ok=()=>Response.json({ok:true,service:"muffin-data",time:new Date().toISOString()},
    {headers:{"x-muffindata-env":"staging","x-robots-tag":"noindex"}});
  for (const responses of [[ok],[()=>new Response(null,{status:401})],[denial,ok,ok]]) {
    await assert.rejects(preflightAccess("staging",machine,async()=>responses.shift()()),/preflight failed/);
  }
});

test("preflight accepts real synthetic guard with fresh proof and atomic replay denial",async()=>{
  const jwt=await makeToken({claims:service});
  const results=[];
  await preflightAccess("staging",machine,async(url,init)=>{
    const req=new Request(url,init);
    req.headers.set("cf-access-jwt-assertion",jwt);
    const denied=await guardNonProductionRequest(req,machine,fetchKeys);
    results.push(denied?.status??200);
    return denied??Response.json({ok:true,service:"muffin-data",time:new Date().toISOString()},
      {headers:{"x-muffindata-env":"staging","x-robots-tag":"noindex"}});
  });
  assert.deepEqual(results,[401,200,401]);
});

test("rollback and release CLI refuse legacy health before accepting release metadata",async()=>{
  const {verifyRelease}=await import("../scripts/ci/access-probe.mjs");
  const seen=[];
  const transport=async url=>{
    seen.push(new URL(url).pathname);
    return Response.json({ok:true,service:"muffin-data",time:new Date().toISOString()},
      {headers:{"x-muffindata-env":"staging","x-robots-tag":"noindex"}});
  };
  await assert.rejects(verifyRelease("staging","bad",machine,transport),/Missing release tree/);
  await assert.rejects(verifyRelease("staging","a".repeat(40),machine,transport),/preflight failed/);
  assert.deepEqual(seen,["/api/health"]);
});
