import test from 'node:test';
import assert from 'node:assert/strict';
import {manage} from './management.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {approvalLedger} from './ledger.mjs';
const approval='b'.repeat(64);
const msg={folder:'INBOX',uid:7,messageId:'<test@example.invalid>'};
const flag={...msg,action:'flag',flag:'\\Seen',set:true};
const move={...msg,action:'move',target:'Desk-Reviewed'};
const draft={...msg,action:'draft',subject:'Synthetic',text:'Synthetic only'};
function snapshot(){
  const totals=new Map(['INBOX','INBOX.Sent','INBOX.Trash','INBOX.Junk','INBOX.Drafts',
    'INBOX.Sellers','INBOX.Frontier Labs','INBOX.Client Communication','INBOX.Desk-Reviewed'].map((p,i)=>[p,i===0?2:0]));
  return {resourceId:'synthetic',complete:true,capturedAt:Date.now(),totals,rows:[
    {path:'INBOX',uid:54,id:'<closed@example.invalid>',parent:null},
    {path:'INBOX',uid:7,id:msg.messageId,parent:null}]};
}
function fixture(){
  let used=false;
  const calls=[];
  const deps={
    readSnapshot:async()=>snapshot(),
    config:{enabled:true,managementAudience:'manager',readerAudience:'reader',
      resourceId:'synthetic',delegate:'operator@example.invalid'},
    verify:async token=>token==='authorized'?{email:'operator@example.invalid',
      audience:'manager',interactive:true,sub:'test'}:null,
    provider:{
      get:async url=>({data:url.endsWith('/text')?{text:draft.text}:url.includes('/INBOX.Drafts/')?{uid:2,path:'INBOX.Drafts',messageId:'<copy@example.invalid>',subject:draft.subject,to:[],cc:[],bcc:[],attachments:[]}:url.endsWith('/me')?
        {mailboxes:[{resourceId:'synthetic',address:'hello@muffindata.online'}]}:
        {path:'INBOX',uid:7,messageId:msg.messageId}}),
      post:async (url,body,options)=>{
        calls.push({url,body,options});
        return {data:{folder:'INBOX.Drafts',uid:2},status:url.endsWith('flags')?200:url.endsWith('move')?204:201};
      }
    },
    ledger:{
      consume:async (key,fingerprint)=>{
        if (used || key!==approval) return null;
        used=true;
        return {consumed:true,fingerprint,id:'test'};
      },
      finish:async()=>{}
    }
  };
  return {deps,calls,run:(op,token='authorized')=>manage(deps,token,op,approval)};
}
for (const [name,change] of Object.entries({
  descendant:s=>s.rows[1].parent=s.rows[0].id,
  ancestor:s=>s.rows[0].parent=s.rows[1].id,
  missing:s=>s.rows[1].parent='lost',
  stale:s=>s.capturedAt-=61000,
  incomplete:s=>s.complete=false,
  mailbox:s=>s.resourceId='other',
  mismatch:s=>s.rows[1].id='different',
  absent:s=>s.rows[0].uid=55
})) test('deny before approval consumption: '+name,async()=>{
  const {deps,run,calls}=fixture();
  let claims=0;
  deps.ledger.consume=async()=>{claims++;return null};
  deps.readSnapshot=async()=>{const s=snapshot();change(s);return s};
  for(const op of [draft,flag,move]) assert.equal(await run(op),'denied');
  assert.equal(claims,0);assert.equal(calls.length,0);
});
test('deny answered and unbound drafts',async()=>{
  const {deps,run,calls}=fixture();
  deps.readSnapshot=async()=>{const s=snapshot();s.totals.set('INBOX.Sent',1);
    s.rows.push({path:'INBOX.Sent',uid:4,id:'reply',parent:msg.messageId});return s};
  for(const op of [draft,{...draft,uid:54},{action:'draft',subject:'Test',text:'test'}])
    assert.equal(await run(op),'denied');
  assert.equal(calls.length,0);
});
for(const lost of [false,true]) test('SQL-backed draft contention, lost response='+lost,async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(readFileSync(new URL('./ledger.sql',import.meta.url),'utf8'));
  const {deps,run}=fixture();
  const hash=x=>createHash('sha256').update(x).digest('hex');
  const fp=hash(JSON.stringify(['test',deps.config.delegate,'hello@muffindata.online','synthetic',
    'INBOX',7,msg.messageId,'/drafts',{subject:draft.subject,text:draft.text}]));
  db.prepare("INSERT INTO desk_operation VALUES(?,?,'test','reviewer',unixepoch(),unixepoch()+60,0,'approved',NULL,NULL,NULL,NULL,NULL)").run(hash(approval),fp);
  deps.ledger=approvalLedger({prepare:sql=>({bind:(...args)=>({first:async()=>db.prepare(sql).get(...args)})})});
  let attempts=0;
  deps.provider.post=async()=>{attempts++;if(lost) throw Error('timeout');return {status:201,data:{folder:'INBOX.Drafts',uid:2}}};
  assert.equal(await run({...draft,text:'changed'}),'denied');
  const results=await Promise.all(Array.from({length:20},()=>run(draft)));
  assert.equal(results.filter(x=>x==='denied').length,19);
  assert.equal(await run(draft),'denied');
  assert.equal(attempts,1);
  assert.equal(db.prepare('SELECT state FROM desk_operation').get().state,lost?'held':'submitted');
});
for (const [input,path] of [[flag,'folders/INBOX/messages/flags'],[move,'folders/INBOX/messages/7/move'],
  [draft,'drafts'],[{action:'folder',name:'Desk-Test'},'folders']]) {
  test(input.action+' exactly once under contention',async()=>{
    const {calls,run}=fixture();
    assert.deepEqual((await Promise.all([run(input),run(input)])).sort(),['denied','submitted']);
    assert.equal(calls.length,1);
    assert.equal(calls[0].url,'https://api.mail.hostinger.com/api/v1/mailboxes/synthetic/'+path);
    assert.deepEqual(calls[0].options,{redirect:'error',retries:0});
  });
}
for(const [i,input] of [{...flag,uid:54},{...move,uid:54},{...flag,flag:'\\Deleted'},
  {...flag,folder:'INBOX.Sent'},{...flag,messageId:'<wrong@example.invalid>'},
  {...move,target:'INBOX.Trash'},{...move,target:'Desk-../send'},
  {...draft,to:['a@example.invalid']},{...draft,subject:'bad\r\nbcc: a@example.invalid'},
  {action:'send'},{action:'delete'},{action:'forward'}].entries())
  test('forbidden operation '+i,async()=>{
    const {run,calls}=fixture();
    assert.equal(await run(input),'denied');assert.equal(calls.length,0);
  });
for(const [i,mutate] of [
  d=>d.config.enabled=false,d=>d.config.managementAudience='reader',
  d=>d.config.delegate='wrong@example.invalid',d=>d.config.resourceId='wrong',
  d=>d.verify=async()=>null,d=>d.ledger.consume=async()=>({id:'test',consumed:true,fingerprint:'wrong'}),
  d=>d.ledger.consume=async()=>{throw Error('offline')},
  d=>d.provider.get=async()=>({data:{mailboxes:[]}}),
  d=>d.verify=async()=>({sub:'test',email:d.config.delegate,audience:'manager',interactive:false})
].entries()) test('deny missing or mismatched authority '+i,async()=>{
  const {deps,run,calls}=fixture();mutate(deps);
  assert.equal(await run(flag),'denied');assert.equal(calls.length,0);
});
for(const outcome of ['timeout',207,500,302])test('hold '+outcome+' without retry',async()=>{
  const {deps,run}=fixture();let calls=0;
  deps.provider.post=async()=>{calls++;if(outcome==='timeout')throw Error();return {status:outcome}};
  assert.equal(await run(flag),'held');assert.equal(await run(flag),'denied');assert.equal(calls,1);
});
test('draft readback mismatch holds and cannot retry',async()=>{
  const {run,calls}=fixture();
  const request={action:'newDraft',subject:'Mismatched',text:'Should differ'};
  assert.equal(await run(request),'held');
  assert.equal(await run(request),'denied');
  assert.equal(calls.length,1);
});
test('recipient-free standalone draft verified by readback',async()=>{
  const {run,deps}=fixture();
  deps.returnReceipt=true;
  const result=await run({action:'newDraft',subject:draft.subject,text:draft.text});
  assert.equal(result.state,'verified');
  assert.equal(result.draftUid,2);
  assert.equal(result.priorHash.length,64);
});
test('replace only an owned draft and verify new provider UID',async()=>{
  const {run,deps}=fixture();
  const prior={uid:2,messageId:'<copy@example.invalid>',subject:draft.subject,text:draft.text};
  const priorHash=createHash('sha256').update(JSON.stringify(prior)).digest('hex');
  const op={action:'editDraft',draftUid:2,priorHash,subject:'Edited',text:'Replacement'};
  deps.readSnapshot=async()=>{
    const s=snapshot();s.totals.set('INBOX.Drafts',1);
    s.rows.push({path:'INBOX.Drafts',uid:2,id:prior.messageId,parent:null});return s;
  };
  deps.returnReceipt=true;
  deps.ledger.owns=async()=>false;
  assert.equal(await run(op),'denied');
  deps.ledger.owns=async()=>true;
  assert.equal(await run({...op,priorHash:'c'.repeat(64)}),'denied');
  const get=deps.provider.get;
  deps.provider.get=async url=>url.endsWith('/3/text')?{data:{text:op.text}}:url.endsWith('/3')?
    {data:{...(await get(url)).data,uid:3,subject:op.subject}}:get(url);
  deps.provider.put=async url=>{
    assert.ok(url.endsWith('/drafts/2'));return {status:200,data:{folder:'INBOX.Drafts',uid:3}};
  };
  const result=await run(op);
  assert.equal(result.state,'verified');assert.equal(result.draftUid,3);
});
function reviewFixture(){
  const f=fixture(), {deps}=f;
  const original={path:'INBOX',uid:7,messageId:msg.messageId,inReplyTo:null,subject:'Call',
    from:{address:'sender@example.invalid'},to:[{address:'hello@muffindata.online'}],cc:[],bcc:[]};
  const copy={uid:2,messageId:'<copy@example.invalid>',subject:'Re: Call',
    text:'Thanks for your enquiry. Would you be open to a founder-led call? Please share your preferred date, time and timezone. Reply STOP to opt out.'};
  const source={text:'Please arrange a call.'};
  const get=deps.provider.get;
  deps.provider.get=async url=>url.endsWith('/7')?{data:original}:url.endsWith('/7/text')?{data:source}:
    url.endsWith('/2')?{data:{...(await get(url)).data,subject:copy.subject}}:
    url.endsWith('/2/text')?{data:{text:copy.text}}:get(url);
  deps.readSnapshot=async()=>{
    const s=snapshot();s.totals.set('INBOX.Drafts',1);
    s.rows.push({path:'INBOX.Drafts',uid:2,id:copy.messageId,parent:null});return s;
  };
  deps.ledger.owns=async()=>true;
  const holds=[];
  deps.ledger.holdReview=async(...args)=>{holds.push(args);return true};
  const op={action:'requestReview',...msg,draftUid:2,consentHash:'1'.repeat(64),basisHash:'2'.repeat(64),
    priorHash:createHash('sha256').update(JSON.stringify(copy)).digest('hex')};
  return {...f,original,copy,source,op,holds};
}
test('approval for review creates one hold and no send or provider writes',async()=>{
  const {deps,op,run,calls,holds}=reviewFixture();
  deps.previewOnly=true;
  assert.equal((await run(op)).fingerprint.length,64);assert.equal(holds.length,0);
  deps.previewOnly=false;
  assert.deepEqual(await run(op),{state:'held_for_review',authorized:false});
  assert.equal(await run(op),'denied');
  assert.equal(holds.length,1);assert.equal(calls.length,0);
});
for(const [name,mutate] of Object.entries({
  closed:f=>f.op.uid=54,override:f=>f.op.to='override',alias:f=>f.original.replyTo={address:'other@example.invalid'},
  optOut:f=>f.source.text='Please stop.',truncated:f=>f.source.truncated=true,wrongTarget:f=>f.original.to=[],
  missingBasis:f=>delete f.op.basisHash,unowned:f=>f.deps.ledger.owns=async()=>false,
  altered:f=>f.copy.text+=' Changed',ambiguous:f=>f.original.inReplyTo='<other@example.invalid>'
})) test('review denied: '+name,async()=>{
  const f=reviewFixture();mutate(f);assert.equal(await f.run(f.op),'denied');
  assert.equal(f.holds.length+f.calls.length,0);
});
