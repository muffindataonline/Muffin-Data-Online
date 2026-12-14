import {createHash} from 'node:crypto';
import {mailClient} from './provider.mjs';
import {readSnapshot} from './snapshot.mjs';
import {classify,proposal} from './triage.mjs';
import {checkInboxCrmLink} from '../worker/hostinger-intake.js';

const hash=value=>createHash('sha256').update(value).digest('hex');
const valid=condition=>{if(!condition)throw Error('monitor unavailable')};
const mailbox='hello@muffindata.online';
const subject=s=>s?.trim().toLowerCase().replace(/^(?:(?:re|fw|fwd):\s*)+/,'');
function key(a){
  const email=a?.address?.trim().toLowerCase();
  if(!email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return '';
  const [local,domain]=email.split('@'), name=local.split('+')[0];
  return /^(?:googlemail|gmail)\.com$/.test(domain)?name.replaceAll('.','')+'@gmail.com':name+'@'+domain;
}
async function crm(env,digest,msg){
  if(!env.DB||!env.HUBSPOT_INBOX_READ_TOKEN)return 'unavailable';
  const match=await env.DB.prepare('SELECT sender_email FROM hostinger_inbox_messages WHERE message_digest=? AND inbox_uid=?')
    .bind(digest,msg.uid).first();
  if(!match||match.sender_email!==msg.from.address.toLowerCase())return 'unmatched';
  return checkInboxCrmLink(env.DB,env,digest);
}
export async function poll(env,slot,transport=fetch){
  const db=env.MONITOR_DB;
  valid(db && env.MONITOR_ENABLED==='true' && Number.isSafeInteger(slot) && slot%900000===0 &&
    /^[a-f0-9]{64}$/.test(env.CLOSED_ID_HASH||''));
  const client=mailClient(env.MAILBOX_ID,env.MAIL_TOKEN,transport);
  let headers,index;
  await readSnapshot(client,env.MAILBOX_ID,(items,inspect)=>{headers=items;index=inspect});
  const closed=headers.find(m=>m.path==='INBOX'&&m.uid===54);
  valid(closed && hash(closed.messageId)===env.CLOSED_ID_HASH && key(closed.from) && subject(closed.subject));
  const byId=new Map(headers.map(m=>[m.messageId,m]));
  let held=0, processed=0, inspected=0;
  const inbox=headers.filter(m=>m.path==='INBOX').sort((a,b)=>b.uid-a.uid);
  // One bounded bulk lookup avoids exhausting D1 calls on an established mailbox.
  const previous=await db.prepare("SELECT digest FROM monitor_item WHERE disposition<>'checking' OR lease_until>unixepoch() LIMIT 10001").all();
  valid(previous.success && previous.results.length<=10000);
  const known=new Set(previous.results.map(row=>row.digest));
  for(const msg of inbox){
    const thread=index(msg.path,msg.uid);
    if(thread.state!=='linked_only'||thread.nodes.some(n=>{
      const h=byId.get(n.id);
      return !key(h.from)||!subject(h.subject)||subject(h.subject)===subject(closed.subject)||
        [h.from,...(h.to||[]),...(h.cc||[]),...(h.bcc||[]),...[h.replyTo].flat()].some(a=>key(a)===key(closed.from));
    })||!/^<[^<>\s@]+@[^<>\s@]+>$/.test(msg.messageId)){held++;continue}
    if(processed>=4)break;
    inspected++;
    const digest=hash(msg.messageId),lease=crypto.randomUUID();
    if(known.has(digest))continue;
    const row=await db.prepare("INSERT INTO monitor_item VALUES(?,'INBOX',?,?,?,'unknown',?,'pending','checking',unixepoch(),unixepoch()+300,?,NULL) "+
      "ON CONFLICT(digest) DO UPDATE SET lease=excluded.lease,lease_until=excluded.lease_until,sent_count=excluded.sent_count "+
      "WHERE monitor_item.disposition='checking' AND monitor_item.lease_until<=unixepoch() AND monitor_item.uid=excluded.uid AND monitor_item.thread_digest=excluded.thread_digest RETURNING digest")
      .bind(digest,msg.uid,msg.messageId,hash(thread.nodes[0].id),thread.sent,lease).first();
    if(!row)continue;
    const path=client.base+'/folders/INBOX/messages/'+msg.uid;
    const body=(await client.get(path+'/text')).data,again=(await client.get(path)).data;
    valid(again.uid===msg.uid&&again.path==='INBOX'&&again.messageId===msg.messageId&&
      again.from?.address===msg.from.address&&again.subject===msg.subject);
    const category=body.truncated||typeof body.text!=='string'||!body.text.trim()?'founder':
      classify(msg.subject+'\n'+body.text,thread.nodes.length>1);
    let link='unchecked',state='manual';
    if(['suppression','bounce'].includes(category))state='suppression_review';
    else if(!thread.sent && thread.nodes.length===1 && proposal(category) && msg.to?.length===1 &&
      msg.to[0].address?.toLowerCase()===mailbox && !msg.cc?.length && !msg.bcc?.length && !msg.replyTo?.length && !msg.replyTo?.address){
      try{link=await crm(env,digest,msg)}catch{link='unavailable'}
      state=link==='link_verified'?'draft_review':'blocked';
    }
    valid(await db.prepare("UPDATE monitor_item SET category=?,crm=?,disposition=?,preview=?,lease_until=0 WHERE digest=? AND lease=? AND disposition='checking' RETURNING digest")
      .bind(category,link,state,state==='draft_review'?proposal(category):null,digest,lease).first());
    processed++;
  }
  const ist=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'short',timeStyle:'short'}).format(slot);
  valid((await db.prepare('INSERT INTO monitor_run VALUES(?,?,?,?,?) ON CONFLICT(slot) DO NOTHING').bind(slot,ist,inspected,held,processed).run()).success);
  return {processed,held};
}
export default {
  fetch(){return new Response(null,{status:404})},
  async scheduled(event,env){
    if(env.MONITOR_ENABLED!=='true')return;
    valid(event.cron==='*/15 * * * *');
    try{await poll(env,event.scheduledTime)}catch{throw Error('Monitoring incomplete. Inspect held items.')}
  }
};
