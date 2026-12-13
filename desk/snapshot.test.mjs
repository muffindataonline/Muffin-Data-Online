import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readSnapshot} from './snapshot.mjs';
const dirs=['INBOX','INBOX.Sent','INBOX.Trash','INBOX.Junk','INBOX.Drafts','INBOX.Sellers',
  'INBOX.Frontier Labs','INBOX.Client Communication','INBOX.Desk-Reviewed'];
function client(change=()=>{}) {
  let inventory=0;
  return {async get(url,options){
    assert.equal(options.redirect,'error');
    const u=new URL(url);
    assert.equal(u.origin,'https://api.mail.hostinger.com');
    if(u.pathname.endsWith('/me'))return {data:{mailboxes:[{address:'hello@muffindata.online',resourceId:'synthetic'}]}};
    if(u.pathname.endsWith('/folders')){
      const data=dirs.map((path,i)=>({path,messageCount:i===0?101:i===8?1:0}));
      change({data,inventory:++inventory});return {data};
    }
    assert.ok(u.pathname.endsWith('/messages'));
    const page=Number(u.searchParams.get('page')),path=decodeURIComponent(u.pathname.split('/').at(-2));
    const total=path==='INBOX'?101:1;
    const data=Array.from({length:Math.min(100,total-100*(page-1))},(_,i)=>{
      const uid=total-100*(page-1)-i;
      return {uid,path,messageId:path+'-'+uid,inReplyTo:null,subject:'discard',from:'discard'};
    });
    const pagination={page,total,perPage:100,totalPages:Math.ceil(total/100)};
    change({page,data,pagination});
    return {data,pagination};
  }};
}
test('read all pages and managed folders, retain only linkage fields',async()=>{
  const s=await readSnapshot(client(),'synthetic');
  assert.equal(s.rows.length,102);
  assert.deepEqual(Object.keys(s.rows[0]),['path','uid','id','parent']);
});
for(const [name,change] of Object.entries({
  drift:({inventory,data})=>{if(inventory===2)data[0].messageCount++},
  traversal:({inventory,data})=>{if(inventory)data[8].path='../send'},
  omitted:({inventory,data})=>{if(inventory)data.shift()},
  short:({page,data})=>{if(page===1)data.pop()},
  stale:({page,pagination})=>{if(page===2)pagination.page=1},
  wrong:({page,data})=>{if(page)data[0].path='other'},
  parent:({page,data})=>{if(page)delete data[0].inReplyTo},
  duplicate:({page,data})=>{if(page===2)data[0].uid=101}
}))test('refuse '+name,async()=>{
  await assert.rejects(readSnapshot(client(change),'synthetic'));
});
test('wrong identity',async()=>await assert.rejects(readSnapshot(client(),'different')));
