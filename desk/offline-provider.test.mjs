// Synthetic transports only. No credentials, network client, or live adapter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {indexSnapshot} from './thread-index.mjs';
import {requestsStop} from '../worker/meeting-template.js';
import {monitoredReads} from './monitor.mjs';
import identity from '../shared/business-identity.json' with {type:'json'};

const hash=x=>createHash('sha256').update(x).digest('hex');
const parent={path:'INBOX',uid:73,id:'<source@example.invalid>',parent:null};
const target='recipient@example.invalid';
const draft={path:'INBOX.Drafts',uid:8,id:'<draft@example.invalid>',parent:parent.id,
  references:[parent.id],to:target,flags:['\\Draft'],uidValidity:91};
function readBack(item) {
  const counts=new Map(['INBOX','INBOX.Sent','INBOX.Trash','INBOX.Junk','INBOX.Drafts','INBOX.Sellers',
    'INBOX.Frontier Labs','INBOX.Client Communication'].map(p=>[p,0]));
  counts.set('INBOX',1); counts.set('INBOX.Drafts',1);
  assert.deepEqual(item,draft);
  const thread=indexSnapshot([parent,item],counts)('INBOX',parent.uid);
  assert.equal(thread.state,'linked_only');
  assert.equal(thread.sent,0);
  assert.equal(thread.nodes[1].parent,parent.id);
}
test('draft readback requires exact ancestry, identity, destination and saved state',()=>{
  readBack(structuredClone(draft));
  for(const change of [{id:parent.id},{parent:null},{uidValidity:92},{uid:9},{to:'other@example.invalid'},
    {references:[]},{flags:[]},{path:'INBOX.Sent'}])assert.throws(()=>readBack({...draft,...change}));
});

function fixture({exclusive=true}={}){
  const sent=[],audit=[],claims=new Map();
  const record=(key,state)=>{audit.push({key:hash(key),state});return state};
  const manual=()=>{if(!exclusive)sent.push({parent:parent.id,to:target,id:'manual'})};
  return {sent,audit,manual,
    async attempt({afterLock=()=>{},lose=false,stop=()=>false}={}){
      const key=parent.id;
      if(!exclusive||stop()||claims.has(key)||sent.length)return record(key,'held');
      claims.set(key,'pending');
      record(key,'reserved');
      await afterLock();
      if(stop()||sent.length){claims.set(key,'blocked');return record(key,'held')}
      sent.push({parent:key,to:target,id:draft.id});
      if(lose)return record(key,'unknown');
      claims.set(key,'accepted');
      return record(key,'accepted');
    },
    reconcile(){
      const matches=sent.filter(m=>m.parent===parent.id);
      const verified=claims.has(parent.id)&&matches.length===1&&matches[0].id===draft.id&&matches[0].to===target;
      if(verified)claims.set(parent.id,'verified');
      return record(parent.id,verified?'verified':'held');
    }};
}
test('shared provider reservation serializes concurrent requests and refuses a manual copy',async()=>{
  const f=fixture();
  const results=await Promise.all([f.attempt({afterLock:f.manual}),f.attempt()]);
  assert.deepEqual(results,['accepted','held']);
  assert.equal(f.sent.length,1);
  assert.equal(f.reconcile(),'verified');
  assert.equal(JSON.stringify(f.audit).includes('example.invalid'),false);
});
test('an application lock alone never establishes webmail exclusivity',async()=>{
  const f=fixture({exclusive:false});
  assert.equal(await f.attempt(),'held');
  f.manual();
  assert.equal(f.reconcile(),'held');
  assert.equal(f.sent.length,1);
});
test('interrupted acceptance reconciles by exact Sent evidence without resubmission',async()=>{
  const f=fixture();
  assert.equal(await f.attempt({lose:true}),'unknown');
  const accepted=f.sent.pop();
  assert.equal(f.reconcile(),'held');
  assert.equal(await f.attempt(),'held');
  f.sent.push({...accepted,to:'other@example.invalid'});
  assert.equal(f.reconcile(),'held');
  f.sent[0]=accepted;
  assert.equal(f.reconcile(),'verified');
  f.sent.push({...accepted});
  assert.equal(f.reconcile(),'held');
  assert.equal(await f.attempt(),'held');
});
test('opt-out received during reservation blocks simulated acceptance',async()=>{
  const f=fixture();let text='';
  assert.equal(await f.attempt({afterLock:()=>{text='STOP'},stop:()=>requestsStop(text)}),'held');
  assert.equal(f.sent.length,0);
});
test('monitor bounds repeated 503 reads, honors rate limits and refuses draft writes',async()=>{
  const pauses=[];let calls=0;
  const read=monitoredReads(async()=>{calls++;return new Response(null,{status:503})},async ms=>pauses.push(ms));
  const options={method:'GET',redirect:'error'};
  assert.equal((await read('https://fixture.invalid/status',options)).status,503);
  assert.equal(calls,3);assert.deepEqual(pauses,[100,200]);
  await assert.rejects(read('https://fixture.invalid/drafts',{method:'POST',redirect:'error'}));
  assert.equal(calls,3);
  const limited=monitoredReads(async()=>new Response(null,{status:429,headers:{'retry-after':'60'}}),()=>assert.fail());
  assert.equal((await limited('https://fixture.invalid/status',options)).status,429);
});

const contact={id:'c1',primary:target,companies:['co1'],archived:false,consent:true,suppressed:false};
const mapping={portal:'248210928',contactId:'c1',companyId:'co1',primary:target,consent:true,suppressed:false};
function crmSimulation(){
  const rows=new Map(),audit=[];
  return {rows,audit,apply(m,contacts,interrupt=false){
    const key=hash([m.portal,m.contactId].join('/'));
    const finish=state=>{audit.push({key,state});return state};
    if(m.portal!==identity.hubspotPortal||m.consent!==true||m.suppressed!==false)return finish('held');
    const matches=contacts.filter(c=>c.id===m.contactId||c.primary.toLowerCase()===m.primary.toLowerCase());
    const [c]=matches;
    if(matches.length!==1||c.id!==m.contactId||c.primary!==m.primary||c.archived!==false||
       c.companies?.length!==1||c.companies[0]!==m.companyId||c.consent!==true||c.suppressed!==false)return finish('held');
    const fingerprint=hash(JSON.stringify([m.primary,m.companyId]));
    if(rows.has(key))return finish(rows.get(key)===fingerprint?'unchanged':'conflict');
    if(interrupt)return finish('failed');
    rows.set(key,fingerprint);return finish('linked');
  }};
}
test('CRM simulation rejects incomplete, ambiguous, archived, suppressed and unconsented evidence',()=>{
  const f=crmSimulation();
  for(const changes of [{portal:'invalid'},{consent:undefined},{suppressed:true},{companyId:'other'},{contactId:'missing'}])
    assert.equal(f.apply({...mapping,...changes},[contact]),'held');
  for(const contacts of [[],[contact,{...contact,id:'c2'}],...[{archived:true},{companies:[]},{primary:'new@example.invalid'},
    {companies:['co1','co2']},{suppressed:true},{consent:false}].map(change=>[{...contact,...change}])])
    assert.equal(f.apply(mapping,contacts),'held');
  assert.equal(f.rows.size,0);
});
test('CRM simulation retries failed writes idempotently and holds conflicting mappings',()=>{
  const f=crmSimulation();
  assert.equal(f.apply(mapping,[contact],true),'failed');
  assert.equal(f.rows.size,0);
  assert.equal(f.apply(mapping,[contact]),'linked');
  assert.equal(f.apply(mapping,[contact]),'unchanged');
  assert.equal(f.apply({...mapping,companyId:'co2'},[{...contact,companies:['co2']}]),'conflict');
  assert.equal(f.rows.size,1);
  assert.equal(JSON.stringify(f.audit).includes(target),false);
});
