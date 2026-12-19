import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,dirname,resolve} from "node:path";

const load = createRequire(createRequire(import.meta.url).resolve("wrangler"));
const {Miniflare,convertV4MiniflareOptions} = load("miniflare");

test("coordinator configs use private environment-specific SQLite namespaces",()=>{
  for(const env of ["development","staging"]){
    const config=JSON.parse(readFileSync("wrangler.probe-nonces."+env+".jsonc","utf8"));
    assert.deepEqual(config,{
      name:"muffin-data-probe-nonces-"+env, main:"worker/probe-nonces.js",
      compatibility_date:"2025-09-01", workers_dev:false, preview_urls:false,
      routes:[],triggers:{crons:[]},vars:{PROBE_ENV:env},
      durable_objects:{bindings:[{name:"PROBE_NONCES",class_name:"ProbeNonces"}]},
      migrations:[{tag:"v1",new_sqlite_classes:["ProbeNonces"]}]
    });
  }
});

test("persisted coordinator survives restart, rolls back failed claims and handles delayed cleanup",async()=>{
  const {outputFiles}=await load("esbuild").build({
    bundle:true,format:"esm",external:["cloudflare:workers"],write:false,
    define:{"Date.now":"globalThis.testNow"},
    stdin:{resolveDir:process.cwd(),contents:`
      import {ProbeNonces as Real} from "./worker/probe-nonces.js";
      export class ProbeNonces extends Real {
        async exercise(now,op,digest,stamp) {
          globalThis.testNow=()=>now*1000;
          const sql=this.ctx.storage.sql;
          if(op==="alarm") await this.alarm();
          if(op==="fail") {
            sql.exec("CREATE TRIGGER reject_claim BEFORE INSERT ON claims BEGIN SELECT RAISE(ABORT,'fixture'); END");
            try { return await this.claim("staging",digest,stamp); }
            catch { return "aborted"; }
            finally { sql.exec("DROP TRIGGER reject_claim"); }
          }
          if(op==="claim") return this.claim("staging",digest,stamp);
          return sql.exec("SELECT count(*) AS n FROM claims").one().n;
        }
      }
      export default {async fetch(req,env){
        const ns=env.COORD;
        return Response.json(await ns.get(ns.idFromName("test")).exercise(...await req.json()));
      }};
    `}
  });
  const root=resolve(tmpdir());
  const dir=mkdtempSync(join(root,"muffin-probes-"));
  const start=()=>new Miniflare(convertV4MiniflareOptions({
    resourcePersistencePath:dir,
    modules:true,script:outputFiles[0].text,compatibilityDate:"2025-09-01",
    durableObjects:{COORD:{className:"ProbeNonces",useSQLite:true}},
    bindings:{PROBE_ENV:"staging"}
  }));
  let mf=start();
  const run=async(...args)=>{
    const res=await mf.dispatchFetch("https://fixture.invalid/",{method:"POST",body:JSON.stringify(args)});
    assert.equal(res.status,200);
    return res.json();
  };
  try {
    const n=Math.floor(Date.now()/1000)+600,a="a".repeat(64),b="b".repeat(64);
    assert.equal(await run(n,"claim",a,n-31),false);
    assert.equal(await run(n,"claim",a,n-30),true);
    await mf.dispose();
    mf=start();
    assert.equal(await run(n,"claim",a,n-30),false);
    assert.equal(await run(n,"claim",b,n+6),false);
    assert.equal(await run(n,"claim",b,n+5),true);
    assert.equal(await run(n+10,"alarm"),2);
    assert.equal(await run(n+11,"fail","c".repeat(64),n+11),"aborted");
    assert.equal(await run(n+11,"count"),2);
    assert.equal(await run(n+46,"claim",a,n),false);
    assert.equal(await run(n+90,"alarm"),0);
  } finally {
    await mf.dispose();
    if(dirname(dir)===root && dir.startsWith(join(root,"muffin-probes-"))) rmSync(dir,{recursive:true,force:true});
  }
});
