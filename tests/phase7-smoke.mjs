import assert from "node:assert/strict";
import test from "node:test";
import { smoke, preflightAccess } from "../scripts/ci/access-probe.mjs";

const tree = "a".repeat(40);
const env = { CF_ACCESS_CLIENT_ID:"b".repeat(32)+".access", CF_ACCESS_CLIENT_SECRET:"synthetic-only-value",
  NONPROD_PROBE_KEY:"c".repeat(64), EXPECTED_RELEASE_COMMIT:"d".repeat(40), EXPECTED_BUILD_RUN:"123" };
const release = {app:"muffin-data", tree, commit:env.EXPECTED_RELEASE_COMMIT, build_run_id:"123"};
const headers = {"x-muffindata-env":"development","x-robots-tag":"noindex, nofollow","content-type":"application/json"};
const run = handler => smoke("development",tree,env,handler);
const login = "https://white-sun-f5cf.cloudflareaccess.com/cdn-cgi/access/login/dev.muffindata.online?state=never-log-this";
for (const [name,response,reason] of [
  ["Access challenge",()=>Response.redirect(login,302),"access-login"],
  ["untrusted destination",()=>Response.redirect("https://other.invalid/",307),"unexpected-redirect"],
  ["invalid service credentials",()=>new Response(null,{status:403}),"access-or-upstream-denied"],
  ["worker rejected",()=>new Response(null,{status:401,headers:{"x-muffin-probe-denied":"1"}}),"worker-denied"],
  ["login HTML",()=>new Response("<html>never-log-this</html>",{headers:{...headers,"content-type":"text/html"}}),"non-json"],
  ["malformed JSON",()=>new Response("never-log-this",{headers}),"malformed-json"],
  ["unexpected HTTP",()=>new Response(null,{status:503}),"unexpected-http-status"],
  ["wrong host",()=>Object.defineProperty(Response.json(release,{headers}),"url",{value:"https://staging.muffindata.online/release.json"}),"unexpected-origin"],
  ...["tree","commit","build_run_id","app"].map(k=>["wrong "+k,()=>Response.json({...release,[k]:"0".repeat(40)},{headers}),"release-identity"])
]) test(name,async()=>{
  let calls=0;
  await assert.rejects(run(async(url,init)=>{
    calls++;
    assert.equal(url,"https://dev.muffindata.online/release.json");
    assert.equal(init.redirect,"manual");
    assert.equal(init.method,"GET");
    return response();
  }),err=>err.message==="Access preflight failed: "+reason);
  assert.equal(calls,1);
});
test("challenge on first negative proof stops all later requests",async()=>{
  let count=0;
  await assert.rejects(preflightAccess("development",env,async()=>{count++;return Response.redirect(login,302)}),/access-login/);
  assert.equal(count,1);
});
test("missing credentials never reach transport",async()=>{
  let count=0;
  await assert.rejects(smoke("development",tree,{},async()=>{count++}),/configuration/);
  assert.equal(count,0);
});
test("matching artifact and authenticated health pass",async()=>{
  const seen=[];
  await run(async(url,init)=>{
    assert.equal(init.headers["CF-Access-Client-Id"],env.CF_ACCESS_CLIENT_ID);
    assert.equal(init.method,"GET");
    seen.push(new URL(url).pathname);
    return Response.json(seen.length===1?release:{service:"muffin-data",ok:true},{headers});
  });
  assert.deepEqual(seen,["/release.json","/api/health"]);
});
