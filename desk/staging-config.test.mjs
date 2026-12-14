import test from 'node:test';
import assert from 'node:assert/strict';
import {stagingConfig} from './staging-config.mjs';
const env={CLOUDFLARE_ACCOUNT_ID:'ae15894c15258b20de48c9e9c524f21d',CLOUDFLARE_API_TOKEN:'synthetic-only',
  DESK_STAGING_DB_ID:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'};
const expected=['desk_event','desk_operation','desk_review_hold'];
function mock(tables=expected,name='muffin-data-desk-audit-isolated'){
  return async(url,o)=>{
    assert.equal(o.redirect,'error');
    if(o.method==='GET')return Response.json({success:true,result:{name,uuid:env.DESK_STAGING_DB_ID}});
    assert.ok(url.endsWith('/query'));
    assert.match(JSON.parse(o.body).sql,/^SELECT name FROM sqlite_master [^;]+$/);
    return Response.json({success:true,result:[{success:true,results:tables.map(name=>({name}))}]});
  };
}
test('reject existing sites and recovery database before network access',async()=>{
  let calls=0;
  for(const id of ['c4f0c33e-e842-4a70-a354-9a54c9434484','ebf9714c-3ebc-4807-96fb-35c7fbf13ce7',
    '2807f35d-243a-4e3d-b32f-c879310dbd8b','b334e938-bc94-4228-9bbf-c1cd6ed1a5b4',undefined])
    await assert.rejects(stagingConfig({...env,DESK_STAGING_DB_ID:id},()=>calls++));
  await assert.rejects(stagingConfig({...env,CLOUDFLARE_ACCOUNT_ID:'wrong'},()=>calls++));
  assert.equal(calls,0);
});
test('unexpected data, wrong name, missing ledger or permission denial blocks binding',async()=>{
  for(const f of [mock([...expected,'submissions']),mock([]),mock(expected,'wrong'),async()=>new Response(null,{status:403})])
    await assert.rejects(stagingConfig(env,f),/Unverified staging ledger/);
});
test('private disabled staging config contains no credentials, trigger or send binding',async()=>{
  const config=await stagingConfig(env,mock());
  assert.equal(config.d1_databases.length,1);
  assert.equal(config.d1_databases[0].binding,'DESK_DB');
  assert.ok(Object.values(config.vars).every(v=>v==='false'));
  assert.deepEqual(config.triggers.crons,[]);
  assert.deepEqual(config.routes,[]);
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false);
  assert.ok(!JSON.stringify(config).includes(env.CLOUDFLARE_API_TOKEN));
  assert.equal(config.services,undefined);
});
