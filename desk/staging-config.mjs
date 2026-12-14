// Read-only verifier for a separately provisioned isolated management ledger.
// This module never creates a database, applies SQL, deploys a Worker, or enables a feature.
const account = 'ae15894c15258b20de48c9e9c524f21d';
const reserved = new Set([
  'c4f0c33e-e842-4a70-a354-9a54c9434484',
  'ebf9714c-3ebc-4807-96fb-35c7fbf13ce7',
  '2807f35d-243a-4e3d-b32f-c879310dbd8b',
  'b334e938-bc94-4228-9bbf-c1cd6ed1a5b4'
]);
const ledger = 'muffin-data-desk-audit-isolated';
const schemaVersion = 1;

const col = (name, type, notnull, dflt_value, pk) => ({name,type,notnull,dflt_value,pk});
const table = (create, columns, indexes, foreignKeys=[]) => ({create,columns,indexes,foreignKeys});
export const deskSchemaContract = Object.freeze({
  version: schemaVersion,
  tables: {
    desk_schema_meta: table(
      'CREATE TABLE desk_schema_meta ( version INTEGER PRIMARY KEY NOT NULL CHECK(version=1) ) STRICT',
      [col('version','INTEGER',1,null,1)],
      [{unique:1,origin:'pk',partial:0,columns:['version']}]),
    desk_operation: table(
      "CREATE TABLE desk_operation ( approval_hash TEXT PRIMARY KEY NOT NULL CHECK(length(approval_hash)=64), fingerprint TEXT NOT NULL UNIQUE CHECK(length(fingerprint)=64), operator_sub TEXT NOT NULL CHECK(length(operator_sub)>0), reviewer_sub TEXT NOT NULL CHECK(length(reviewer_sub)>0 AND reviewer_sub<>operator_sub), approved_at INTEGER NOT NULL, expires_at INTEGER NOT NULL CHECK(expires_at>approved_at AND expires_at<=approved_at+600), protected INTEGER NOT NULL DEFAULT 1 CHECK(protected IN (0,1)), state TEXT NOT NULL DEFAULT 'approved' CHECK(state IN ('approved','revoked','claimed','held','submitted')), claimed_at INTEGER, finished_at INTEGER, draft_uid INTEGER, draft_hash TEXT, source_hash TEXT ) STRICT",
      [
        col('approval_hash','TEXT',1,null,1), col('fingerprint','TEXT',1,null,0),
        col('operator_sub','TEXT',1,null,0), col('reviewer_sub','TEXT',1,null,0),
        col('approved_at','INTEGER',1,null,0), col('expires_at','INTEGER',1,null,0),
        col('protected','INTEGER',1,'1',0), col('state','TEXT',1,"'approved'",0),
        col('claimed_at','INTEGER',0,null,0), col('finished_at','INTEGER',0,null,0),
        col('draft_uid','INTEGER',0,null,0), col('draft_hash','TEXT',0,null,0),
        col('source_hash','TEXT',0,null,0)
      ],
      [
        {unique:1,origin:'pk',partial:0,columns:['approval_hash']},
        {unique:1,origin:'u',partial:0,columns:['fingerprint']}
      ]),
    desk_event: table(
      'CREATE TABLE desk_event ( trace TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(trace,state) ) STRICT',
      [
        col('trace','TEXT',1,null,1), col('actor','TEXT',1,null,0),
        col('action','TEXT',1,null,0), col('state','TEXT',1,null,2),
        col('at','INTEGER',1,'unixepoch()',0)
      ],
      [{unique:1,origin:'pk',partial:0,columns:['trace','state']}]),
    desk_review_hold: table(
      'CREATE TABLE desk_review_hold ( thread_hash TEXT PRIMARY KEY NOT NULL CHECK(length(thread_hash)=64), approval_hash TEXT UNIQUE NOT NULL REFERENCES desk_operation(approval_hash), source_uid INTEGER NOT NULL CHECK(source_uid>0 AND source_uid<>54), draft_uid INTEGER NOT NULL CHECK(draft_uid>0), draft_hash TEXT NOT NULL CHECK(length(draft_hash)=64), consent_hash TEXT NOT NULL CHECK(length(consent_hash)=64), basis_hash TEXT NOT NULL CHECK(length(basis_hash)=64 AND basis_hash<>consent_hash), received_at INTEGER NOT NULL DEFAULT(unixepoch()) ) STRICT',
      [
        col('thread_hash','TEXT',1,null,1), col('approval_hash','TEXT',1,null,0),
        col('source_uid','INTEGER',1,null,0), col('draft_uid','INTEGER',1,null,0),
        col('draft_hash','TEXT',1,null,0), col('consent_hash','TEXT',1,null,0),
        col('basis_hash','TEXT',1,null,0), col('received_at','INTEGER',1,'unixepoch()',0)
      ],
      [
        {unique:1,origin:'pk',partial:0,columns:['thread_hash']},
        {unique:1,origin:'u',partial:0,columns:['approval_hash']}
      ],
      [{id:0,seq:0,table:'desk_operation',from:'approval_hash',to:'approval_hash',on_update:'NO ACTION',on_delete:'NO ACTION',match:'NONE'}])
  },
  triggers: {
    desk_guard: "CREATE TRIGGER desk_guard BEFORE UPDATE ON desk_operation WHEN NOT ((OLD.state='approved' AND NEW.state IN ('revoked','claimed')) OR (OLD.state='claimed' AND NEW.state IN ('held','submitted'))) OR OLD.fingerprint<>NEW.fingerprint OR OLD.approval_hash<>NEW.approval_hash OR OLD.operator_sub<>NEW.operator_sub OR OLD.reviewer_sub<>NEW.reviewer_sub OR OLD.approved_at<>NEW.approved_at OR OLD.expires_at<>NEW.expires_at OR OLD.protected<>NEW.protected BEGIN SELECT RAISE(ABORT,'invalid transition'); END",
    immutable_event: "CREATE TRIGGER immutable_event BEFORE UPDATE ON desk_event BEGIN SELECT RAISE(ABORT,'immutable'); END",
    retain_event: "CREATE TRIGGER retain_event BEFORE DELETE ON desk_event BEGIN SELECT RAISE(ABORT,'retained'); END",
    freeze_hold: "CREATE TRIGGER freeze_hold BEFORE UPDATE ON desk_review_hold BEGIN SELECT RAISE(ABORT,'review hold'); END",
    keep_hold: "CREATE TRIGGER keep_hold BEFORE DELETE ON desk_review_hold BEGIN SELECT RAISE(ABORT,'review hold'); END"
  }
});

const deny = () => { throw new Error('Unverified staging ledger'); };
// Normalize SQL formatting without normalizing string literals. SQLite compares
// quoted values case-sensitively, so lowercasing the complete DDL could accept
// a schema whose CHECK constraint has materially different behavior.
const normSql = value => {
  const literals = [];
  const protectedSql = String(value || '').replace(/'(?:''|[^'])*'/g, literal => {
    const marker = `\u0000${literals.length}\u0000`;
    literals.push(literal);
    return marker;
  });
  const normalized = protectedSql.toLowerCase().replace(/\s+/g,' ').trim()
    .replace(/\s*([(),=<>])\s*/g,'$1').replace(/;$/,'');
  return normalized.replace(/\u0000(\d+)\u0000/g, (_match, index) => literals[Number(index)]);
};
const normDefault = value => value === null || value === undefined ? null :
  normSql(value).replace(/^\((.*)\)$/,'$1');
const asInt = value => Number(value);

export async function stagingConfig(env, request = fetch) {
  const id = env?.DESK_STAGING_DB_ID;
  if (env?.CLOUDFLARE_ACCOUNT_ID !== account ||
      typeof env?.CLOUDFLARE_API_TOKEN !== 'string' || !env.CLOUDFLARE_API_TOKEN.trim() ||
      typeof id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
      reserved.has(id)) deny();

  const url = 'https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'+id;
  async function read(path, sql) {
    try {
      const response = await request(url+path, {
        method: sql ? 'POST' : 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {Authorization:'Bearer '+env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},
        ...(sql ? {body:JSON.stringify({sql})} : {})
      });
      if (!response.ok) deny();
      const body = await response.json();
      if (body?.success !== true) deny();
      return body.result;
    } catch {
      deny();
    }
  }
  async function rows(sql) {
    const result = await read('/query',sql);
    if (!Array.isArray(result) || result.length !== 1 ||
        result[0]?.success !== true || !Array.isArray(result[0].results)) deny();
    return result[0].results;
  }

  const meta = await read('',null);
  if (meta?.uuid !== id || meta.name !== ledger) deny();

  const objects = await rows("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name<>'_cf_KV' ORDER BY type,name");
  if (!Array.isArray(objects)) deny();
  const objectMap = new Map();
  for (const object of objects) {
    if (!object || !['table','trigger'].includes(object.type) ||
        typeof object.name !== 'string' || objectMap.has(object.type+':'+object.name)) deny();
    if (object.name === 'd1_migrations' && object.type === 'table') continue;
    objectMap.set(object.type+':'+object.name,object);
  }
  const expectedObjectKeys = [
    ...Object.keys(deskSchemaContract.tables).map(name=>'table:'+name),
    ...Object.keys(deskSchemaContract.triggers).map(name=>'trigger:'+name)
  ].sort();
  if (JSON.stringify([...objectMap.keys()].sort()) !== JSON.stringify(expectedObjectKeys)) deny();

  for (const [name, spec] of Object.entries(deskSchemaContract.tables)) {
    const object = objectMap.get('table:'+name);
    if (normSql(object.sql) !== normSql(spec.create)) deny();
    const info = await rows('PRAGMA table_info('+name+')');
    const actualColumns = info.map(c=>({
      name:c.name, type:String(c.type||'').toUpperCase(), notnull:asInt(c.notnull),
      dflt_value:normDefault(c.dflt_value), pk:asInt(c.pk)
    }));
    const expectedColumns = spec.columns.map(c=>({...c,dflt_value:normDefault(c.dflt_value)}));
    if (JSON.stringify(actualColumns) !== JSON.stringify(expectedColumns)) deny();

    const fks = await rows('PRAGMA foreign_key_list('+name+')');
    const actualFks = fks.map(f=>({
      id:asInt(f.id), seq:asInt(f.seq), table:f.table, from:f.from, to:f.to,
      on_update:String(f.on_update||'').toUpperCase(),
      on_delete:String(f.on_delete||'').toUpperCase(),
      match:String(f.match||'').toUpperCase()
    })).sort((a,b)=>a.id-b.id||a.seq-b.seq);
    const expectedFks = spec.foreignKeys;
    if (JSON.stringify(actualFks) !== JSON.stringify(expectedFks)) deny();

    const listed = await rows('PRAGMA index_list('+name+')');
    const actualIndexes = [];
    for (const index of listed) {
      if (typeof index.name !== 'string' || !/^[A-Za-z0-9_]+$/.test(index.name)) deny();
      const indexInfo = await rows('PRAGMA index_info('+index.name+')');
      actualIndexes.push({
        unique:asInt(index.unique), origin:String(index.origin||'').toLowerCase(),
        partial:asInt(index.partial),
        columns:indexInfo.sort((a,b)=>asInt(a.seqno)-asInt(b.seqno)).map(c=>c.name)
      });
    }
    const sortIndexes = values=>values.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
    if (JSON.stringify(sortIndexes(actualIndexes)) !== JSON.stringify(sortIndexes(spec.indexes))) deny();
  }

  for (const [name, sql] of Object.entries(deskSchemaContract.triggers)) {
    const object = objectMap.get('trigger:'+name);
    if (normSql(object.sql) !== normSql(sql)) deny();
  }

  const versionRows = await rows('SELECT version FROM desk_schema_meta');
  if (versionRows.length !== 1 || asInt(versionRows[0].version) !== schemaVersion) deny();

  return {
    name:'muffin-data-desk-management-staging',
    account_id:account,
    main:'desk/service.mjs',
    compatibility_date:'2026-06-01',
    compatibility_flags:['nodejs_compat'],
    workers_dev:false,
    preview_urls:false,
    routes:[],
    triggers:{crons:[]},
    vars:{DESK_ENABLED:'false',MANAGEMENT_ENABLED:'false',BUSINESS_MANAGEMENT_ENABLED:'false'},
    d1_databases:[{binding:'DESK_DB',database_name:ledger,database_id:id}]
  };
}

