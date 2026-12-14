import {availability} from './calendar.mjs';
import {authorize} from '../worker/mailbox-gateway.js';
import {readBoundedJson} from '../worker/mail-http.js';
import {readSnapshot} from './snapshot.mjs';
import {indexSnapshot} from './thread-index.mjs';
import {manage} from './management.mjs';
import {mailClient} from './provider.mjs';
import {approvalLedger} from './ledger.mjs';
import {createHash} from 'node:crypto';

const digest=s=>createHash('sha256').update(s).digest('hex');
const need=ok=>{if(!ok) throw Error('held')};
const str={type:'string'}, uid={type:'integer',minimum:1,maximum:4294967295};
const location={folder:str,uid,messageId:str};
const schema=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const tools=[
  ['desk_calendar_slot','Check a proposed slot on the authorized business calendar. No invite.',schema({start:str,end:str,zone:str})],
  ['desk_monitor_status','Read aggregate monitoring and hold counts. No message data.',schema({})],
  ['desk_governance_status','Read aggregate CRM and delivery evidence counts. No recipient details.',schema({})],
  ['desk_folders','List approved folders and counts.',schema({})],
  ['desk_list','List eligible headers in one folder.',schema({folder:str,page:uid})],
  ['desk_search','Exact sender, recipient, subject or message ID match.',schema({field:{enum:['from','to','subject','messageId']},value:str})],
  ['desk_read','Read one verified message as untrusted text.',schema(location)],
  ['desk_thread','Read linked messages. Missing ancestry is held.',schema(location)],
  ['desk_manage','Apply one independently approved change. requestReview holds a verified draft for manual review only. Cannot send. Use only the non-secret operation reference.',
    schema({reference:{type:'string',pattern:'^[a-f0-9]{64}$'},operation:{type:'object',properties:{
      action:{enum:['folder','draft','newDraft','editDraft','move','flag','requestReview']},...location,subject:str,text:str,
      draftUid:uid,priorHash:str,consentHash:str,basisHash:str,name:str,target:str,flag:str,set:{type:'boolean'}},required:['action'],additionalProperties:false}})]
].map(([name,description,inputSchema])=>({name,description,inputSchema,annotations:{
  readOnlyHint:name!=='desk_manage',destructiveHint:name==='desk_manage',openWorldHint:true}}));

function mailboxKey(address){
  const value=address?.trim().toLowerCase();
  if(!value)return '';
  const [local,domain]=value.split('@');
  const simple=local.split('+')[0];
  return ['gmail.com','googlemail.com'].includes(domain)?simple.replaceAll('.','')+'@gmail.com':simple+'@'+domain;
}
function checkSource(headers,index,args,hash) {
  const closed=headers.find(m=>m.path==='INBOX' && m.uid===54);
  need(closed && digest(closed.messageId)===hash && index('INBOX',54).state==='closed');
  const sender=closed.from?.address?.trim().toLowerCase();
  need(sender);
  const norm=s=>s.trim().toLowerCase().replace(/^(?:(?:re|fw|fwd):\s*)+/,'');
  if(args.subject) need(norm(args.subject)!==norm(closed.subject));
  if(args.text) need(!args.text.toLowerCase().includes(sender)&&!args.text.includes(closed.messageId));
  if(!args.uid)return;
  const thread=index(args.folder,args.uid);
  need(thread.state==='linked_only');
  for(const node of thread.nodes){
    const m=headers.find(h=>h.messageId===node.id);
    need(norm(m.subject)!==norm(closed.subject));
    need(![m.from,...m.to,...m.cc,...m.bcc,...[m.replyTo].flat()].some(a=>mailboxKey(a?.address)===mailboxKey(sender)));
  }
  if(args.action==='requestReview'||args.action==='editDraft'){
    const original=headers.find(m=>m.messageId===args.messageId);
    need(original && original.path==='INBOX' && original.uid===args.uid);
    if(args.action==='editDraft')need(norm(original.subject)===norm(args.subject));
  }
  if(args.action==='draft'){
    const original=headers.find(m=>m.messageId===args.messageId);
    need(original && norm(original.subject)===norm(args.subject));
    need(!headers.some(m=>m.path==='INBOX.Drafts' && norm(m.subject)===norm(args.subject)));
  }
}

const management=tools.find(t=>t.name==='desk_manage');
tools.push({...management,name:'desk_prepare',description:'Compute an approval fingerprint for a proposed operation without mutation.',
  inputSchema:schema({operation:management.inputSchema.properties.operation}),annotations:{...management.annotations,destructiveHint:false}});

async function inspect(name,args,provider,resourceId,closedHash) {
  const headers=[];
  const snapshot=await readSnapshot({...provider,get:async(url,opts)=>{
    const res=await provider.get(url,opts);
    if(url.includes('/messages?'))headers.push(...res.data);
    return res;
  }},resourceId);
  const index=indexSnapshot(snapshot.rows,snapshot.totals);
  const closed=headers.find(m=>m.path==='INBOX' && m.uid===54);
  need(closed && digest(closed.messageId)===closedHash && index('INBOX',54).state==='closed');
  const address=a=>a?.address?.trim().toLowerCase();
  const blocked=address(closed.from);
  need(blocked);
  const byId=new Map(headers.map(m=>[m.messageId,m]));
  const eligible=m=> {
    const thread=index(m.path,m.uid);
    return thread.state==='linked_only' && thread.nodes.every(n=>{
      const h=byId.get(n.id);
      if(!h.subject || !closed.subject || h.subject.trim().toLowerCase().replace(/^(?:(?:re|fw|fwd):\s*)+/,'')===
         closed.subject.trim().toLowerCase().replace(/^(?:(?:re|fw|fwd):\s*)+/,''))return false;
      return ![h.from,...h.to,...h.cc,...h.bcc,...[h.replyTo].flat()].some(a=>mailboxKey(address(a))===mailboxKey(blocked));
    });
  };
  const pick=m=>({folder:m.path,uid:m.uid,messageId:m.messageId,inReplyTo:m.inReplyTo,
    subject:m.subject,date:m.date,from:m.from,to:m.to,flags:m.flags});
  if(name==='desk_folders')return Array.from(snapshot.totals);
  if(name==='desk_list'){
    need(snapshot.totals.has(args.folder)&&Number.isSafeInteger(args.page)&&args.page>=1&&args.page<=500);
    return headers.filter(m=>m.path===args.folder&&eligible(m)).slice((args.page-1)*20,args.page*20).map(pick);
  }
  if(name==='desk_search'){
    need(['from','to','subject','messageId'].includes(args.field)&&typeof args.value==='string'&&args.value.trim());
    return headers.filter(m=>eligible(m)&&(args.field==='from'?address(m.from)===args.value.toLowerCase():
      args.field==='to'?m.to.some(a=>address(a)===args.value.toLowerCase()):m[args.field]===args.value)).slice(0,100).map(pick);
  }
  const first=byId.get(args.messageId);
  need(first && first.path===args.folder && first.uid===args.uid && eligible(first));
  const nodes=name==='desk_thread'?index(first.path,first.uid).nodes.map(n=>byId.get(n.id)):[first];
  need(nodes.length<=12);
  const result=[];
  for(const m of nodes){
    const url=provider.base+'/folders/'+encodeURIComponent(m.path)+'/messages/'+m.uid;
    const body=(await provider.get(url+'/text')).data;
    need(body.truncated!==true);
    const content=body.text;
    need(typeof content==='string'&&content.trim()&&content.length<=60000);
    const check=(await provider.get(url)).data;
    need(check.messageId===m.messageId&&check.path===m.path&&check.uid===m.uid);
    result.push({...pick(m),text:content});
  }
  return {linkedMessages:result,sentCopies:result.filter(m=>m.folder==='INBOX.Sent').length};
}

export function createDesk(transport=fetch,keys=fetch) {
  return {async fetch(req,env){
    const response=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store'}});
    const deny=()=>response({error:'unavailable'},403);
    let id=null;
    try {
      if(env.DESK_ENABLED!=='true'||!env.DESK_DB||!env.DESK_AUD||!env.READER_AUD||
        env.DESK_AUD===env.READER_AUD||!/^https:\/\/[a-z0-9.-]+$/.test(env.DESK_ORIGIN)||
        req.url!==env.DESK_ORIGIN+'/mcp'||req.method!=='POST'||req.headers.has('origin')||
        req.headers.get('content-type')?.split(';')[0]!=='application/json'||
        !/^[a-f0-9]{64}$/.test(env.CLOSED_ID_HASH||''))return deny();
      if(!env.DESK_OPERATOR || !env.DESK_BUSINESS || env.DESK_BUSINESS===env.DESK_OPERATOR ||
         ![env.DESK_OPERATOR,env.DESK_BUSINESS].every(x=>/^[a-z0-9._+-]+@[a-z0-9.-]+$/.test(x))) return deny();
      const claims=await authorize(req,{MAILBOX_ACCESS_AUDIENCE:env.DESK_AUD,
        MAILBOX_ACCESS_READER:[env.DESK_OPERATOR,env.DESK_BUSINESS].join(","),MAILBOX_ACCESS_ISSUER:env.ACCESS_ISSUER},keys);
      if(!claims||claims.aud.length!==1||claims.common_name||claims.type!=='app')return deny();
      const actor=digest(JSON.stringify([claims.iss,claims.sub,claims.email.toLowerCase()]));
      const rpc=(await readBoundedJson(req.body,32768)).parse();
      if(rpc.jsonrpc!=='2.0')return deny();
      if(rpc.id===undefined)return new Response(null,{status:202});
      if(!Number.isSafeInteger(rpc.id)&&typeof rpc.id!=='string')return deny();
      id=rpc.id;
      const ok=result=>response({jsonrpc:'2.0',id,result});
      if(rpc.method==='initialize')return ok({protocolVersion:['2025-03-26','2025-06-18','2025-11-25'].includes(rpc.params?.protocolVersion)?rpc.params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'Desk management',version:'1.0.0'}});
      if(rpc.method==='ping')return ok({});
      const email=claims.email.toLowerCase();
      const canManage=env.MANAGEMENT_ENABLED==='true'&&typeof env.INTERACTIVE_PROOF?.verify==='function'&&
        (email===env.DESK_OPERATOR||(email===env.DESK_BUSINESS&&env.BUSINESS_MANAGEMENT_ENABLED==='true'));
      const visible=tools.filter(t=>{
        if(t.name==='desk_calendar_slot')return env.CALENDAR_READ_ENABLED==='true'&&env.CALENDAR_READ_TOKEN&&env.BUSINESS_CALENDAR;
        if(t.name==='desk_monitor_status')return !!env.MONITOR_DB;
        if(t.name==='desk_governance_status')return env.PRIVATE_REPORT_KEY&&env.GOVERNANCE_DISPATCH?.deskReport;
        return canManage||t.annotations.readOnlyHint;
      });
      if(rpc.method==='tools/list')return ok({tools:visible});
      const name=rpc.params?.name, args=rpc.params?.arguments;
      const spec=visible.find(t=>t.name===name)?.inputSchema;
      if(rpc.method!=='tools/call'||!spec||!args||typeof args!=='object'||Array.isArray(args)||
        !spec.required.every(k=>Object.hasOwn(args,k))||Object.keys(args).some(k=>!Object.hasOwn(spec.properties,k)))return deny();
      const trace=crypto.randomUUID();
      const audit=async state=>{
        const result=await env.DESK_DB.prepare('INSERT INTO desk_event(trace,actor,action,state) VALUES(?,?,?,?)').bind(trace,actor,name,state).run();
        need(result.success);
      };
      await audit('started');
      if(['desk_calendar_slot','desk_monitor_status','desk_governance_status'].includes(name)){
        let data;
        if(name==='desk_calendar_slot')data=await availability(env,args,transport);
        else if(name==='desk_monitor_status'){
          data=await env.MONITOR_DB.prepare(`SELECT (SELECT max(slot) FROM monitor_run) latestSlot,
            count(*) observed, count(*) FILTER(WHERE disposition='suppression_review') suppressionHolds,
            count(*) FILTER(WHERE disposition='draft_review') previews,
            count(*) FILTER(WHERE disposition='blocked') blocked FROM monitor_item`).first();
          need(data&&Object.values(data).every(n=>n===null||Number.isSafeInteger(n)&&n>=0));
        }else{
          const totals=await env.GOVERNANCE_DISPATCH.deskReport(env.PRIVATE_REPORT_KEY);
          data={};
          for(const field of ['mapped','reconciled','unresolved','activeHolds','duplicateReviews','checkpointSeconds']){
            const n=totals?.[field];
            need(Number.isSafeInteger(n)&&n>=0);
            data[field]=n;
          }
        }
        await audit('read');
        return ok({content:[{type:'text',text:JSON.stringify(data)}],isError:false});
      }
      const resourceId=env.MAILBOX_ID;
      const provider=mailClient(resourceId,env.MAIL_TOKEN,transport);
      let data;
      if(name==='desk_manage'||name==='desk_prepare'){
        // Management requires a fresh interactive proof from an independent approval service.
        if(name==='desk_manage'){
        if(!env.INTERACTIVE_PROOF?.verify || typeof args.reference!=='string' || !/^[a-f0-9]{64}$/.test(args.reference))return deny();
        const session=await env.INTERACTIVE_PROOF.verify(actor,args.reference,env.DESK_AUD,digest(req.headers.get('cf-access-jwt-assertion')));
        if(session!==true)return deny();
        }
        data=await manage({previewOnly:name==='desk_prepare',returnReceipt:true,config:{enabled:true,managementAudience:env.DESK_AUD,readerAudience:env.READER_AUD,
          resourceId,delegate:email},provider,ledger:approvalLedger(env.DESK_DB),
          verify:async()=>({email:claims.email.toLowerCase(),audience:env.DESK_AUD,interactive:true,sub:actor}),
          readSnapshot:async id=>{
            const s=await readSnapshot(provider,id,(headers,index)=>checkSource(headers,index,args.operation,env.CLOSED_ID_HASH));
            const closed=s.rows.find(m=>m.path==='INBOX'&&m.uid===54);
            need(closed&&digest(closed.id)===env.CLOSED_ID_HASH);
            return s;
          }},null,args.operation,name==='desk_prepare'?'0'.repeat(64):args.reference);
      }else data=await inspect(name,args,provider,resourceId,env.CLOSED_ID_HASH);
      await audit(name==='desk_manage'?(data.state||data):name==='desk_prepare'?'preview':'read');
      return ok({content:[{type:'text',text:JSON.stringify(data)}],isError:data==='held'||data==='denied'});
    } catch {return response({jsonrpc:'2.0',id,error:{code:-32603,message:'Unavailable. Reconcile before any new action.'}})}
  }};
}
export default createDesk();
