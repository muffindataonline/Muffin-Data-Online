import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const fromWrangler=createRequire(require.resolve('wrangler'));
const {Miniflare,convertV4MiniflareOptions}=fromWrangler('miniflare');
const {build}=fromWrangler('esbuild');
test('isolated Worker denies unauthenticated calls and cannot deliver',async()=>{
  const source=await build({entryPoints:['desk/service.mjs'],bundle:true,format:'esm',platform:'neutral',
    external:['node:crypto'],write:false});
  const script=source.outputFiles[0].text;
  const opts={name:'isolated-management',modules:true,compatibilityDate:'2026-06-01',
    compatibilityFlags:['nodejs_compat'],script,d1Databases:['DESK_DB'],bindings:{
      DESK_ENABLED:'true',DESK_ORIGIN:'https://desk.example.invalid',DESK_AUD:'synthetic',
      READER_AUD:'other',DESK_OPERATOR:'operator@example.invalid',DESK_BUSINESS:'business@example.invalid',
      ACCESS_ISSUER:'https://test.cloudflareaccess.com',CLOSED_ID_HASH:'a'.repeat(64)}};
  let attempts=0;
  opts.outboundService=()=>{attempts++;return new Response(null,{status:403})};
  const mf=new Miniflare(convertV4MiniflareOptions({workers:[opts]}));
  try{
    const worker=await mf.getWorker(opts.name);
    const db=await mf.getD1Database('DESK_DB',opts.name);
    const {unstable_splitSqlQuery}=require('wrangler');
    for(const sql of unstable_splitSqlQuery(readFileSync(new URL('./ledger.sql',import.meta.url),'utf8')))
      await db.prepare(sql).run();
    for(const path of ['/mcp','/send','/reply','/dispatch']){
      const res=await worker.fetch(opts.bindings.DESK_ORIGIN+path,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
      assert.equal(res.status,403);
    }
    assert.equal((await db.prepare('SELECT count(*) AS n FROM desk_operation').first()).n,0);
    assert.equal(attempts,0);
    console.log('Isolated bundle SHA-256',createHash('sha256').update(script).digest('hex'));
  }finally{await mf.dispose()}
});
