import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {assessInbound,deskReport} from '../worker/inbound-assessment.js';
import {monitoredReads,assess} from './monitor.mjs';
import {proposal} from './triage.mjs';
import {availability} from './calendar.mjs';

const key='a'.repeat(64),closed='f'.repeat(64),now='2026-12-14T00:00:00Z';
const hash=value=>createHash('sha256').update(value).digest('hex');
const msg={uid:56,from:{address:'buyer+case@example.invalid'}};
const input={uid:56,digest:'b'.repeat(64),senderHash:hash(msg.from.address),category:'buyer',previewHash:hash(proposal('buyer'))};
function fixture(){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE hostinger_inbox_messages(message_digest,inbox_uid,sender_email,received_at);
    CREATE TABLE crm_lead_links(email,hubspot_contact_id,inbox_uid,classification,verified_at,submission_id);
    CREATE TABLE crm_duplicate_review(match_type,match_key,status);
    CREATE TABLE hostinger_thread_replies(message_digest,inbox_uid,recipient,state);
    CREATE TABLE outreach_ledger(state);
    CREATE TABLE email_suppressions(email_norm,domain_norm,scope,status);
    CREATE TABLE crm_evidence_checkpoint(checkpoint_id,verified_at,snapshot_sha256);
    INSERT INTO crm_lead_links VALUES('buyer+case@example.invalid','123',56,'genuine','2026-12-13',NULL);`);
  sqlite.prepare("INSERT INTO hostinger_inbox_messages VALUES(?,56,?,'2026-12-12')").run(input.digest,msg.from.address);
  const DB={prepare:sql=>{
    assert.match(sql,/^SELECT/i);
    const query=sqlite.prepare(sql);
    return {first:()=>query.get(),bind:(...args)=>({first:()=>query.get(Object.fromEntries(args.map((a,i)=>['?'+(i+1),a])))})};
  }};
  return {sqlite,env:{DB,APP_ENV:'production',MONITOR_ASSESSMENT_ENABLED:'true',CLOSED_ID_HASH:closed,PRIVATE_MONITOR_KEY:key}};
}
test('assessment denies reused keys, extra arguments, tampered fixed text and protected identities before a query',async()=>{
  const {env}=fixture();
  assert.equal(await assessInbound(env,'wrong',input,now),'unauthorized');
  for(const k of ['PRIVATE_DISPATCH_KEY','OUTREACH_TRANSPORT_KEY','PRIVATE_REPORT_KEY'])
    assert.equal(await assessInbound({...env,[k]:key},key,input,now),'unauthorized');
  for(const patch of [{uid:54},{digest:closed},{category:'supplier'},{recipient:'unknown'},{previewHash:key},{uid:'56'}])
    assert.equal(await assessInbound(env,key,{...input,...patch},now),'invalid');
});
for(const [name,sql,expected] of [
  ['no snapshot','','checkpoint_required'],
  ['tagged alias',"INSERT INTO email_suppressions VALUES('buyer@example.invalid',NULL,'email','active')",'suppressed'],
  ['company',"INSERT INTO email_suppressions VALUES(NULL,'example.invalid','domain','pending_reverification')",'suppressed'],
  ['existing send',"INSERT INTO hostinger_thread_replies VALUES('other',42,'buyer@example.invalid','reconciled_sent')",'conflict'],
  ['ambiguous',"INSERT INTO hostinger_thread_replies VALUES('other',42,'buyer@example.invalid','ambiguous')",'conflict'],
  ['duplicate company',"INSERT INTO crm_duplicate_review VALUES('domain','example.invalid','open')",'conflict'],
  ['duplicate contact',"INSERT INTO crm_lead_links VALUES('other@example.invalid','123',57,'genuine','2026-12-13',NULL)",'conflict'],
  ['different mapping',"UPDATE crm_lead_links SET inbox_uid=34",'unmatched']
])test('read only policy holds '+name,async()=>{
  const {sqlite,env}=fixture();
  sqlite.exec(sql);
  assert.equal(await assessInbound(env,key,input,now),expected);
});
test('monitor RPC contains no message text, recipient or send action and rejects invented outcomes',async()=>{
  let calls=0;
  const env={PRIVATE_MONITOR_KEY:key,GOVERNANCE_DISPATCH:{assessInbound:async(k,q)=>{
    calls++;assert.equal(k,key);assert.deepEqual(q,input);return 'send';
  }}};
  assert.equal(await assess(env,input.digest,msg,'buyer'),'unavailable');assert.equal(calls,1);
});
test('report role cannot reuse the monitoring key',async()=>{
  const {env}=fixture();
  Object.assign(env,{PRIVATE_REPORT_KEY:'d'.repeat(64),DESK_REPORT_ENABLED:'true'});
  assert.equal(await deskReport(env,key),null);
  assert.equal((await deskReport(env,env.PRIVATE_REPORT_KEY)).mapped,1);
  assert.equal(await deskReport({...env,PRIVATE_REPORT_KEY:key},key),null);
});
test('retry transient GETs twice at most, no replay on authorization or writes',async()=>{
  for(const [status,count] of [[500,3],[408,3],[403,1],[401,1],[400,1],[429,1]]){
    let n=0;
    const read=monitoredReads(async()=>{n++;return new Response(null,{status})},async()=>{});
    await read('x',{method:'GET',redirect:'error'});
    await assert.rejects(read('x',{method:'POST',redirect:'error'}));assert.equal(n,count);
  }
});
test('read recovers from timeout and rate limiting without ignoring Retry-After',async()=>{
  const delays=[];let n=0;
  const read=monitoredReads(async()=>{
    if(!n++)throw new TypeError('network');
    return n===2?new Response(null,{status:429,headers:{'retry-after':'1'}}):new Response();
  },async d=>delays.push(d));
  assert.equal((await read('x',{method:'GET',redirect:'error'})).status,200);
  assert.deepEqual(delays,[100,1000]);
});
test('calendar rejects personal fallback before any network call',async()=>{
  let calls=0;
  await assert.rejects(availability({CALENDAR_READ_ENABLED:'true',BUSINESS_CALENDAR:'personal@example.invalid',
    CALENDAR_READ_TOKEN:'fixture'},{start:'2099-01-01T00:00:00Z',end:'2099-01-01T00:30:00Z',zone:'Asia/Kolkata'},async()=>calls++));
  assert.equal(calls,0);
});
