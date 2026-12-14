import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stagingConfig,deskSchemaContract} from './staging-config.mjs';

const env={
  CLOUDFLARE_ACCOUNT_ID:'ae15894c15258b20de48c9e9c524f21d',
  CLOUDFLARE_API_TOKEN:'synthetic-only',
  DESK_STAGING_DB_ID:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
};
const ledger='muffin-data-desk-audit-isolated';
const reserved=[
  'c4f0c33e-e842-4a70-a354-9a54c9434484',
  'ebf9714c-3ebc-4807-96fb-35c7fbf13ce7',
  '2807f35d-243a-4e3d-b32f-c879310dbd8b',
  'b334e938-bc94-4228-9bbf-c1cd6ed1a5b4'
];

function fixture(overrides={}) {
  const indexByName=new Map();
  const objects=[
    ...Object.entries(deskSchemaContract.tables).map(([name,spec])=>({type:'table',name,tbl_name:name,sql:spec.create})),
    ...Object.entries(deskSchemaContract.triggers).map(([name,sql])=>({
      type:'trigger',name,tbl_name:name==='desk_guard'?'desk_operation':
        name==='immutable_event'||name==='retain_event'?'desk_event':'desk_review_hold',sql
    }))
  ];
  const columns={};
  const foreignKeys={};
  const indexes={};
  for(const [name,spec] of Object.entries(deskSchemaContract.tables)){
    columns[name]=structuredClone(spec.columns);
    foreignKeys[name]=structuredClone(spec.foreignKeys);
    indexes[name]=spec.indexes.map((index,i)=>{
      const indexName='sqlite_autoindex_'+name+'_'+(i+1);
      indexByName.set(indexName,index.columns);
      return {seq:i,name:indexName,unique:index.unique,origin:index.origin,partial:index.partial};
    });
  }
  const data={
    objects,
    columns,
    foreignKeys,
    indexes,
    versionRows:[{version:deskSchemaContract.version}],
    identity:{name:ledger,uuid:env.DESK_STAGING_DB_ID},
    status:200,
    ...overrides
  };
  let calls=0;
  const request=async(url,options)=>{
    calls++;
    assert.equal(options.redirect,'error');
    assert.match(url,/^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/ae15894c15258b20de48c9e9c524f21d\/d1\/database\//);
    assert.equal(options.headers.Authorization,'Bearer '+env.CLOUDFLARE_API_TOKEN);
    if(options.method==='GET')return Response.json({success:true,result:data.identity},{status:data.status});
    const sql=JSON.parse(options.body).sql;
    let results=[];
    if(sql.startsWith('SELECT type,name,tbl_name,sql FROM sqlite_master')) results=data.objects;
    else if(sql==='SELECT version FROM desk_schema_meta') results=data.versionRows;
    else {
      const m=sql.match(/^PRAGMA (table_info|foreign_key_list|index_list|index_info)\(([A-Za-z0-9_]+)\)$/);
      assert.ok(m,'unexpected schema query: '+sql);
      const [,kind,name]=m;
      if(kind==='table_info')results=data.columns[name]||[];
      else if(kind==='foreign_key_list')results=data.foreignKeys[name]||[];
      else if(kind==='index_list')results=data.indexes[name]||[];
      else {
        const indexName=name;
        const tableName=[...indexByName.entries()].find(([key])=>key===indexName)?.[1];
        results=tableName||[];
        results=results.map((column,seqno)=>({seqno,cid:seqno,name:column}));
      }
    }
    return Response.json({success:true,result:[{success:true,results}]},{status:data.status});
  };
  return {request,get calls(){return calls;},data};
}

test('accepts the exact isolated v1 ledger schema and renders only a disabled private DESK_DB config',async()=>{
  const mock=fixture();
  const config=await stagingConfig(env,mock.request);
  assert.deepEqual(config.d1_databases,[{binding:'DESK_DB',database_name:ledger,database_id:env.DESK_STAGING_DB_ID}]);
  assert.deepEqual(config.vars,{DESK_ENABLED:'false',MANAGEMENT_ENABLED:'false',BUSINESS_MANAGEMENT_ENABLED:'false'});
  assert.equal(config.name,'muffin-data-desk-management-staging');
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false);
  assert.deepEqual(config.routes,[]);
  assert.deepEqual(config.triggers,{crons:[]});
  assert.equal(config.services,undefined);
  assert.ok(!JSON.stringify(config).includes(env.CLOUDFLARE_API_TOKEN));
  assert.ok(mock.calls>0);
});

test('the authoritative isolated schema records its explicit version and UID 54 exclusion',async()=>{
  const sql=await readFile(new URL('./ledger.sql',import.meta.url),'utf8');
  assert.match(sql,/CREATE TABLE desk_schema_meta[\s\S]*version INTEGER PRIMARY KEY NOT NULL CHECK\(version=1\)/);
  assert.match(sql,/INSERT INTO desk_schema_meta\(version\) VALUES \(1\)/);
  assert.match(sql,/source_uid INTEGER NOT NULL CHECK\(source_uid>0 AND source_uid<>54\)/);
  assert.equal(Object.keys(deskSchemaContract.tables).length,4);
  assert.equal(Object.keys(deskSchemaContract.triggers).length,5);
});

test('rejects every reserved database, malformed ID, missing ID, account mismatch, and missing credentials before network access',async()=>{
  const mock=fixture();
  for(const id of [...reserved,'not-a-uuid',undefined,'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE'])
    await assert.rejects(stagingConfig({...env,DESK_STAGING_DB_ID:id},mock.request),/Unverified staging ledger/);
  await assert.rejects(stagingConfig({...env,CLOUDFLARE_ACCOUNT_ID:'wrong'},mock.request),/Unverified staging ledger/);
  for(const token of [undefined,'','   '])
    await assert.rejects(stagingConfig({...env,CLOUDFLARE_API_TOKEN:token},mock.request),/Unverified staging ledger/);
  assert.equal(mock.calls,0);
});

test('rejects wrong database identity, HTTP denial, and malformed API responses',async()=>{
  for(const overrides of [
    {identity:{name:ledger,uuid:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'}},
    {identity:{name:'wrong',uuid:env.DESK_STAGING_DB_ID}},
    {status:403},
    {objects:null}
  ]){
    const mock=fixture(overrides);
    await assert.rejects(stagingConfig(env,mock.request),/Unverified staging ledger/);
  }
});

test('rejects missing and unexpected tables or triggers',async()=>{
  const baseline=fixture();
  await assert.rejects(stagingConfig(env,fixture({...baseline.data,objects:baseline.data.objects.filter(x=>x.name!=='desk_event')}).request));
  const extra=fixture();
  extra.data.objects.push({type:'table',name:'unexpected_table',tbl_name:'unexpected_table',sql:'CREATE TABLE unexpected_table(x)'});
  await assert.rejects(stagingConfig(env,extra.request));
  const missingTrigger=fixture();
  missingTrigger.data.objects=missingTrigger.data.objects.filter(x=>x.name!=='keep_hold');
  await assert.rejects(stagingConfig(env,missingTrigger.request));
});

test('rejects column drift in type, nullability, default, or primary key',async()=>{
  for(const change of [
    c=>{c[1].type='BLOB';},
    c=>{c[2].notnull=0;},
    c=>{c[6].dflt_value='0';},
    c=>{c[0].pk=0;}
  ]){
    const mock=fixture();
    change(mock.data.columns.desk_operation);
    await assert.rejects(stagingConfig(env,mock.request),/Unverified staging ledger/);
  }
});

test('rejects constraint or strict-table drift from canonical SQL',async()=>{
  const mock=fixture();
  mock.data.objects.find(x=>x.name==='desk_review_hold').sql=
    mock.data.objects.find(x=>x.name==='desk_review_hold').sql.replace('source_uid<>54','source_uid<>55');
  await assert.rejects(stagingConfig(env,mock.request),/Unverified staging ledger/);
  const mock2=fixture();
  mock2.data.objects.find(x=>x.name==='desk_operation').sql=
    mock2.data.objects.find(x=>x.name==='desk_operation').sql.replace(') STRICT',')');
  await assert.rejects(stagingConfig(env,mock2.request),/Unverified staging ledger/);
  const caseDrift=fixture();
  caseDrift.data.objects.find(x=>x.name==='desk_operation').sql=
    caseDrift.data.objects.find(x=>x.name==='desk_operation').sql.replace("'approved'","'APPROVED'");
  await assert.rejects(stagingConfig(env,caseDrift.request),/Unverified staging ledger/);
  const literalWhitespaceDrift=fixture();
  literalWhitespaceDrift.data.objects.find(x=>x.name==='desk_guard').sql=
    literalWhitespaceDrift.data.objects.find(x=>x.name==='desk_guard').sql.replace('invalid transition','invalid  transition');
  await assert.rejects(stagingConfig(env,literalWhitespaceDrift.request),/Unverified staging ledger/);
});

test('rejects missing, altered, or unexpected foreign keys',async()=>{
  const missing=fixture();
  missing.data.foreignKeys.desk_review_hold=[];
  await assert.rejects(stagingConfig(env,missing.request),/Unverified staging ledger/);
  const altered=fixture();
  altered.data.foreignKeys.desk_review_hold[0].to='fingerprint';
  await assert.rejects(stagingConfig(env,altered.request),/Unverified staging ledger/);
  const extra=fixture();
  extra.data.foreignKeys.desk_operation=[{id:0,seq:0,table:'desk_review_hold',from:'approval_hash',to:'approval_hash',
    on_update:'NO ACTION',on_delete:'NO ACTION',match:'NONE'}];
  await assert.rejects(stagingConfig(env,extra.request),/Unverified staging ledger/);
});

test('rejects missing, altered, or extra indexes including uniqueness/partial-index drift',async()=>{
  const missing=fixture();
  missing.data.indexes.desk_operation.pop();
  await assert.rejects(stagingConfig(env,missing.request),/Unverified staging ledger/);
  const altered=fixture();
  altered.data.indexes.desk_review_hold[0].unique=0;
  await assert.rejects(stagingConfig(env,altered.request),/Unverified staging ledger/);
  const extra=fixture();
  extra.data.indexes.desk_event.push({seq:1,name:'extra_idx',unique:0,origin:'c',partial:0});
  await assert.rejects(stagingConfig(env,extra.request),/Unverified staging ledger/);
});

test('rejects migration-version mismatch or missing migration record',async()=>{
  const wrong=fixture({versionRows:[{version:2}]});
  await assert.rejects(stagingConfig(env,wrong.request),/Unverified staging ledger/);
  const missing=fixture({versionRows:[]});
  await assert.rejects(stagingConfig(env,missing.request),/Unverified staging ledger/);
  const duplicate=fixture({versionRows:[{version:1},{version:1}]});
  await assert.rejects(stagingConfig(env,duplicate.request),/Unverified staging ledger/);
});

test('rejects trigger body drift, unverified bindings, and credential leakage',async()=>{
  const mock=fixture();
  mock.data.objects.find(x=>x.name==='retain_event').sql=
    mock.data.objects.find(x=>x.name==='retain_event').sql.replace("'retained'","'changed'");
  await assert.rejects(stagingConfig(env,mock.request),/Unverified staging ledger/);
  const config=await stagingConfig(env,fixture().request);
  assert.equal(config.d1_databases.length,1);
  assert.deepEqual(Object.keys(config.d1_databases[0]).sort(),['binding','database_id','database_name']);
  assert.equal(config.d1_databases[0].binding,'DESK_DB');
});

