import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createDesk} from './service.mjs';
import {mailClient} from './provider.mjs';

const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256',modulusLength:2048,publicExponent:new Uint8Array([1,0,1])};
const pair=await crypto.subtle.generateKey(algorithm,true,['sign','verify']);
const publicKey=await crypto.subtle.exportKey('jwk',pair.publicKey);
const part=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const root='https://desk.example.invalid',issuer='https://test.cloudflareaccess.com';
const operator='founder@example.invalid', business='office@example.invalid';
async function call(message,overrides={},config={}){
  const head=part({kid:'fixture',alg:'RS256'})+'.'+part({aud:['desk'],iss:issuer,sub:'user',type:'app',
    email:operator,exp:Math.floor(Date.now()/1000)+100,...overrides});
  const signature=await crypto.subtle.sign(algorithm,pair.privateKey,Buffer.from(head));
  const assertion=head+'.'+Buffer.from(signature).toString('base64url');
  const mock=async(url,opts)=>{
    const response=data=>Response.json({data});
    if(url.endsWith('/me')){assert.equal(opts.method,'GET');return response({mailboxes:[{resourceId:'test',address:'hello@muffindata.online'}]})}
    if(url.endsWith('/folders')){assert.equal(opts.method,'GET');return response(['INBOX','INBOX.Sent','INBOX.Junk','INBOX.Trash','INBOX.Drafts',
      'INBOX.Sellers','INBOX.Client Communication','INBOX.Frontier Labs'].map((path,i)=>({path,messageCount:i?0:2})))}
    const records=[7].map(uid=>({uid,path:'INBOX',messageId:'id'+uid,inReplyTo:null,
      from:{address:'from'+uid+'@example.invalid'},to:[],cc:[],bcc:[],subject:'subject'+uid}));
    if(url.includes('/messages/search?')){
      assert.equal(opts.method,'POST');
      assert.deepEqual(JSON.parse(opts.body),{uid:'1:53,55:*'});
      const path=decodeURIComponent(new URL(url).pathname.split('/').at(-3));
      const data=records.filter(m=>m.path===path);
      return Response.json({data,pagination:{page:1,perPage:100,totalPages:Math.ceil(data.length/100),total:data.length}});
    }
    assert.equal(opts.method,'GET');
    if(url.endsWith('/7/text'))return response({text:'fixture'});
    if(url.endsWith('/7'))return response(records[0]);
    throw Error('unexpected provider operation');
  };
  const service=createDesk(mock,async()=>Response.json({keys:[{...publicKey,kid:'fixture',alg:'RS256'}]}));
  const req=new Request(root+'/mcp',{method:'POST',headers:{'content-type':'application/json','cf-access-jwt-assertion':assertion},
    body:JSON.stringify({jsonrpc:'2.0',id:1,...message})});
  return service.fetch(req,{DESK_ENABLED:'true',DESK_ORIGIN:root,ACCESS_ISSUER:issuer,DESK_AUD:'desk',READER_AUD:'reader',
    DESK_OPERATOR:operator,DESK_BUSINESS:business,MAILBOX_ID:'test',MAIL_TOKEN:'fixture',
    CLOSED_ID_HASH:createHash('sha256').update('id54').digest('hex'),
    DESK_DB:{prepare:()=>({bind:()=>({run:async()=>({success:true})})})},...config});
}
const list={method:'tools/list'};
const invoke=(name,args)=>({method:'tools/call',params:{name,arguments:args}});
for(const [key,claims] of Object.entries({wrong:{email:'other@example.invalid'},expired:{exp:1},reader:{aud:['reader']},
  shared:{aud:['desk','reader']},machine:{common_name:'service'},issuer:{iss:root}}))
  test('management rejects '+key,async()=>assert.equal((await call(list,claims)).status,403));
const manage={MANAGEMENT_ENABLED:'true',INTERACTIVE_PROOF:{verify:async()=>false}};
test('only operator can request management with interactive verification',async()=>{
  for(const [claims,env,n] of [[{},manage,7],[{email:business},manage,5],[{}, {},5]]){
    const names=(await (await call(list,claims,env)).json()).result.tools.map(x=>x.name);
    assert.equal(names.length,n);assert.ok(!names.some(x=>/send|forward|dispatch/.test(x)));
  }
  const listed=await (await call(list,{},manage)).json();
  const action=listed.result.tools.find(x=>x.name==='desk_manage').inputSchema.properties.operation.properties.action.enum;
  assert.deepEqual(action,['folder','move','flag','requestReview']);
  assert.equal((await call(invoke('desk_manage',{reference:'a'.repeat(64),operation:{action:'folder',name:'Desk-Ok'}}),{},manage)).status,403);
});
test('read tools filter closed thread and validate exact message identity',async()=>{
  for(const [name,args] of [['desk_list',{folder:'INBOX',page:1}],['desk_search',{field:'from',value:'from7@example.invalid'}],
    ['desk_read',{folder:'INBOX',uid:7,messageId:'id7'}],['desk_thread',{folder:'INBOX',uid:7,messageId:'id7'}]]){
    const r=await (await call(invoke(name,args))).json();
    assert.match(r.result.content[0].text,/id7/);assert.doesNotMatch(r.result.content[0].text,/id54/);
  }
  for(const uid of [54,8])assert.ok((await (await call(invoke('desk_read',{folder:'INBOX',uid,messageId:'id'+uid}))).json()).error);
});
test('provider refuses send endpoints, redirects to other origins and traversal',async()=>{
  let attempts=0;
  const api=mailClient('test','fixture',()=>{attempts++});
  for(const url of [api.base+'/send',api.base+'/drafts/1/send','https://other.invalid/me',api.base+'/folders/../messages/flags'])
    await assert.rejects(api.post(url,{}));
  const search=api.base+'/folders/INBOX/messages/search?page=1&perPage=100&sort=-uid';
  await assert.rejects(api.post(search,{uid:'54'}));
  await assert.rejects(api.post(search,{}));
  assert.equal(attempts,0);
});
test('business requires explicit enable and separate proof, reader audience always denied',async()=>{
  const enabled={...manage,BUSINESS_MANAGEMENT_ENABLED:'true'};
  const roles=await Promise.all([operator,business].map(email=>call(list,{email,sub:email},enabled)));
  for(const res of roles)assert.ok((await res.json()).result.tools.some(t=>t.name==='desk_manage'));
  assert.equal((await call(list,{email:business,aud:['reader']},enabled)).status,403);
  assert.equal((await call(invoke('desk_manage',{reference:'f'.repeat(64),operation:{action:'requestReview'}}),{email:business},enabled)).status,403);
});
test('aggregate tools require bindings, drop unrecognized fields and never accept recipient parameters',async()=>{
  const totals={mapped:8,reconciled:3,unresolved:0,activeHolds:1,duplicateReviews:0,checkpointSeconds:1234};
  const config={PRIVATE_REPORT_KEY:'c'.repeat(64),GOVERNANCE_DISPATCH:{
    deskReport:async()=>({...totals,unexpected:'private'})},MAIL_TOKEN:null};
  const report=invoke('desk_governance_status',{});
  assert.equal((await call(report)).status,403);
  assert.equal((await call(invoke('desk_governance_status',{recipient:'wrong'}),{},config)).status,403);
  assert.equal((await call(report,{aud:['reader']},config)).status,403);
  const result=await (await call(report,{},config)).json();
  assert.deepEqual(JSON.parse(result.result.content[0].text),totals);
  const missing=await (await call(report,{}, {...config,GOVERNANCE_DISPATCH:{deskReport:async()=>null}})).json();
  assert.ok(missing.error);
});
test('read-only monitoring totals remain isolated from mailbox credentials',async()=>{
  const counts={latestSlot:900000,observed:3,suppressionHolds:0,previews:1,blocked:2};
  const config={MAIL_TOKEN:null,MONITOR_DB:{prepare:sql=>{
    assert.match(sql,/^SELECT/);return {first:async()=>counts};
  }}};
  const result=await (await call(invoke('desk_monitor_status',{}),{},config)).json();
  assert.deepEqual(JSON.parse(result.result.content[0].text),counts);
});
