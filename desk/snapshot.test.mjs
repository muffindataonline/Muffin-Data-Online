import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readSnapshot} from './snapshot.mjs';
const dirs=['INBOX','INBOX.Sent','INBOX.Trash','INBOX.Junk','INBOX.Drafts','INBOX.Sellers',
  'INBOX.Frontier Labs','INBOX.Client Communication','INBOX.Desk-Reviewed'];
const safeInboxUids=Array.from({length:201},(_,i)=>201-i).filter(uid=>uid!==54);
function client(change=()=>{},inboxCount=201) {
  let inventory=0;
  return {
    async get(url,options){
      assert.equal(options.redirect,'error');
      const u=new URL(url);
      assert.equal(u.origin,'https://api.mail.hostinger.com');
      if(u.pathname.endsWith('/me'))return {data:{mailboxes:[{address:'hello@muffindata.online',resourceId:'synthetic'}]}};
      if(u.pathname.endsWith('/folders')){
        const data=dirs.map((path,i)=>({path,messageCount:path==='INBOX'?inboxCount:path==='INBOX.Desk-Reviewed'?1:0}));
        change({data,inventory:++inventory});return {data};
      }
      throw Error('unexpected GET');
    },
    async post(url,body,options){
      assert.equal(options.redirect,'error');
      assert.deepEqual(body,{uid:'1:53,55:*'});
      const u=new URL(url);
      assert.ok(u.pathname.endsWith('/messages/search'));
      const page=Number(u.searchParams.get('page')),path=decodeURIComponent(u.pathname.split('/').at(-3));
      const ids=path==='INBOX'?safeInboxUids:path==='INBOX.Desk-Reviewed'?[1]:[];
      const total=ids.length,pages=Math.ceil(total/100);
      const data=ids.slice((page-1)*100,page*100).map(uid=>({uid,path,messageId:path+'-'+uid,inReplyTo:null,subject:'discard',from:'discard'}));
      const pagination={page,total,perPage:100,totalPages:pages};
      change({page,data,pagination});
      return {data,pagination};
    }
  };
}
test('search excludes UID 54 at the provider and retains only safe linkage metadata',async()=>{
  const s=await readSnapshot(client(),'synthetic');
  assert.equal(s.rows.length,201);
  assert.equal(s.rows.some(row=>row.path==='INBOX'&&row.uid===54),false);
  assert.deepEqual(Object.keys(s.rows[0]),['path','uid','id','parent']);
});
test('provider-filtered inventory remains accurate if UID 54 was already absent',async()=>{
  const s=await readSnapshot(client(()=>{},200),'synthetic');
  assert.equal(s.totals.get('INBOX'),200);
  assert.equal(s.rows.filter(row=>row.path==='INBOX').length,200);
  assert.equal(s.rows.some(row=>row.path==='INBOX'&&row.uid===54),false);
});
for(const [name,change] of Object.entries({
  drift:({inventory,data})=>{if(inventory===2)data[0].messageCount++},
  traversal:({inventory,data})=>{if(inventory)data[0].path='../send'},
  omitted:({inventory,data})=>{if(inventory)data.shift()},
  short:({page,data})=>{if(page===1)data.pop()},
  stale:({page,pagination})=>{if(page===2)pagination.page=1},
  wrong:({page,data})=>{if(page)data[0].path='other'},
  parent:({page,data})=>{if(page)delete data[0].inReplyTo},
  duplicate:({page,data})=>{if(page===2)data[0].uid=safeInboxUids[0]}
}))test('refuse '+name,async()=>{await assert.rejects(readSnapshot(client(change),'synthetic'))});
test('wrong identity',async()=>await assert.rejects(readSnapshot(client(),'different')));
