import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exclusiveTransport } from '../worker/outreach-transport.js';
import { prepareMeeting, controlledDraft, requestsStop } from '../worker/meeting-template.js';
import { sha256 } from '../worker/mail-http.js';
import { findSentReceipt } from '../worker/hostinger-mail.js';
import { target } from '../worker/controlled-reply.js';

const key = 'synthetic-only-'.repeat(3);
const mailbox = { address: 'hello@muffindata.online', resourceId: 'mock' };
const to = 'person@example.test';
const source = { uid: 17, path: 'INBOX', flags: [], subject: 'Hello', messageId: '<test@example.test>',
  from: {address: to}, to: [mailbox] };
const contentHash = await sha256(JSON.stringify([source.messageId, to, source.subject, 'Hello']));
const msg = { outreach_id: 'reply_0123456789abcdef', to, ...prepareMeeting(),
  reply: { uid: source.uid, messageId: source.messageId, contentHash } };

function fixture(mode) {
  const events = [];
  const adapter = exclusiveTransport(async url => {
    const path = new URL(url).pathname;
    if (path.endsWith('/me')) return Response.json({data:{mailboxes:[mailbox]}});
    if (path.endsWith('/17')) return Response.json({data:source});
    if (path.endsWith('/text')) return Response.json({data:{text:'Hello'}});
    if (path.endsWith('/search')) return Response.json({data:[],pagination:{total:0}});
    if (path.endsWith('/INBOX.Sent/messages')) return Response.json({data:[],pagination:{page:1,perPage:1,total:0,totalPages:0}});
    events.push('unexpected provider operation');
    throw Error('unexpected');
  });
  let used = false;
  const env = { OUTREACH_ADAPTER_ENV:'production', OUTREACH_ADAPTER_ENABLED:'true',
    OUTREACH_TRANSPORT_KEY:key, HOSTINGER_MAILBOX_RESOURCE_ID:'mock', HOSTINGER_AGENTIC_MAIL_API_TOKEN:'mock',
    REPLY_AUTHORITY:{ async authorizeReply(k,input) {
      if (k !== key || input.outreach_id !== msg.outreach_id || mode === 'denied' || used) return false;
      used = true;
      return true;
    }},
    EXCLUSIVE_OUTBOUND:{async submitExclusive({sender,reference,thread,payload}) {
      assert.equal(thread,source.messageId);
      assert.deepEqual(payload.to,[to]);
      assert.deepEqual(payload.inReplyTo,{uid:17,folder:'INBOX'});
      events.push(reference);
      if (mode === 'lost') throw Error('unknown');
      assert.equal(sender,mailbox.address);
      const digest = await sha256(JSON.stringify([sender,reference,thread,payload]));
      return {accepted:true,reference,digest:mode === 'mismatch' ? '0'.repeat(64) : digest};
    }} };
  const call = (data = msg, auth = key) => adapter.fetch(new Request('https://outreach-transport.internal/send',
    {method:'POST',headers:{authorization:'Bearer '+auth},body:JSON.stringify(data)}),env);
  return {events,env,call};
}

test('No provider, disabled, wrong token, legacy modes and held UID fail closed',async()=>{
  const {events,env,call}=fixture();
  assert.equal((await call(msg,'wrong')).status,401);
  assert.equal((await call({...msg,reply:{...msg.reply,uid:54}})).status,400);
  assert.equal((await call({...msg,text:msg.text+' extra'})).status,400);
  env.WRITTEN_REPLY_ONCE_TARGET='legacy';
  assert.equal((await call()).status,404);
  delete env.WRITTEN_REPLY_ONCE_TARGET;
  delete env.EXCLUSIVE_OUTBOUND;
  assert.equal((await call()).status,404);
  assert.equal(target({PRIVATE_DISPATCH_ENABLED:'false'}),null);
  assert.deepEqual(events,[]);
});
test('Concurrent exclusive claims, ambiguous results and rollback never replay',async()=>{
  for (const mode of ['allowed','denied','lost','mismatch']) {
    const {events,env,call}=fixture(mode);
    const outcomes=await Promise.all([call(),call(),call()].map(async r=>(await (await r).json()).status));
    assert.equal(outcomes.filter(s=>s==='accepted').length,mode==='allowed'?1:0);
    if (mode==='lost' || mode==='mismatch') assert.ok(outcomes.every(s=>s==='ambiguous'));
    env.OUTREACH_ADAPTER_ENABLED='false';
    assert.equal((await call()).status,404);
    assert.deepEqual(events,mode==='denied'?[]:[msg.outreach_id]);
  }
});
test('Scheduling templates reject stale slots, free text and altered subjects', () => {
  const slot = '2026-12-21T12:30Z';
  const { subject, text } = prepareMeeting(slot);
  const before = '2026-12-20T00:00Z';
  assert.ok(controlledDraft(subject, text, before));
  assert.equal(controlledDraft(subject, text, slot), false);
  assert.equal(controlledDraft(subject, text + ' extra', before), false);
  assert.equal(controlledDraft('Other', text, before), false);
  assert.equal(prepareMeeting('2026-02-30T12:00Z'), null);
  assert.ok(requestsStop('STOP'));
  assert.ok(requestsStop('Please do not contact me'));
});

test('A competing manual copy or inconsistent thread index blocks reconciliation', async () => {
  const thread = {messageId:source.messageId,subject:msg.subject,text:msg.text};
  const copy = {path:'INBOX.Sent',uid:20,messageId:'<copy@example.test>',from:mailbox,
    to:[{address:to}],subject:msg.subject,inReplyTo:source.messageId};
  const other = {...copy,uid:21,messageId:'<manual@example.test>'};
  for (const matches of [[copy],[other],[copy,other],[],[{...copy,uid:22}]]) {
    const queries = [];
    const client = {
      async verifyMailbox(){},
      async sentSearch(query) {
        queries.push(query);
        const data = query.body ? [copy] : matches;
        return {data,pagination:{total:data.length}};
      },
      async sentText(){return {text:msg.text.trimEnd()+'\n\nReference: '+msg.outreach_id};}
    };
    assert.equal(await findSentReceipt(client,msg.outreach_id,to),null);
    const proof = await findSentReceipt(client,msg.outreach_id,to,thread);
    assert.equal(proof,matches.length===1 && matches[0]===copy ? await sha256(copy.messageId) : null);
    assert.deepEqual(queries,[{body:'Reference: '+msg.outreach_id},{header:'In-Reply-To:'+source.messageId}]);
  }
});

test('Malformed suppression and duplicate results cannot establish clearance', async () => {
  const {screenSuppression,screenDuplicates} = await import('../worker/outreach-governance.js');
  for (const result of [null, {success:true}, {success:false,results:[]}, {success:true,results:{}}]) {
    const db = {prepare:()=>({bind:()=>({all:async()=>result})})};
    await assert.rejects(screenSuppression(db,to,'example.test'),/screening_unavailable/);
    await assert.rejects(screenDuplicates(db,{emailNorm:to,domainNorm:'example.test'}),/screening_unavailable/);
  }
});
