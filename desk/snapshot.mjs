// Metadata-only snapshot. UID 54 is excluded provider-side before any message rows are returned.
import {indexSnapshot} from './thread-index.mjs';
const requireValid = ok => { if (!ok) throw Error('metadata snapshot unavailable'); };
const excludedUidSet='1:53,55:*';
export async function readSnapshot(provider, resourceId, validateHeaders) {
  requireValid(typeof resourceId==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(resourceId));
  const capturedAt=Date.now();
  const root='https://api.mail.hostinger.com/api/v1';
  const read=async(url,body)=>{
    requireValid(Date.now()-capturedAt<=60000);
    return body===undefined?provider.get(url,{redirect:'error',retries:0}):
      provider.post(url,body,{redirect:'error',retries:0});
  };
  const accounts=(await read(root+'/me'))?.data?.mailboxes;
  requireValid(Array.isArray(accounts) && accounts.length===1 && accounts[0].resourceId===resourceId &&
    accounts[0].address==='hello@muffindata.online');
  const base=root+'/mailboxes/'+resourceId+'/folders';
  const inventory=async()=>{
    const records=(await read(base))?.data;
    requireValid(Array.isArray(records) && records.length>=8 && records.length<=40);
    const result=new Map();
    for(const {path,messageCount} of records) {
      requireValid(typeof path==='string' && !result.has(path) &&
        Number.isSafeInteger(messageCount) && messageCount>=0 && messageCount<=10000);
      result.set(path,messageCount);
    }
    return result;
  };
  const totals=await inventory(), rows=[], metadata=[], safeTotals=new Map();
  indexSnapshot([],new Map([...totals.keys()].map(path=>[path,0])));
  let budget=36;
  for(const [path,folderCount] of totals) {
    const search=async page=>{
      requireValid(--budget>=0);
      const url=base+'/'+encodeURIComponent(path)+'/messages/search?page='+page+'&perPage=100&sort=-uid';
      return read(url,{uid:excludedUidSet});
    };
    const first=await search(1), total=first?.pagination?.total;
    requireValid(Number.isSafeInteger(total)&&total>=0&&total<=folderCount);
    const pages=Math.ceil(total/100);
    const accept=(result,page)=>{
      const {data,pagination:p}=result||{};
      requireValid(p?.page===page&&p.perPage===100&&p.total===total&&p.totalPages===pages&&
        Array.isArray(data)&&data.length===Math.min(100,total-(page-1)*100));
      for(const m of data) {
        requireValid(m.path===path&&m.uid!==54&&Object.hasOwn(m,'inReplyTo'));
        if(validateHeaders)metadata.push(m);
        rows.push({path,uid:m.uid,id:m.messageId,parent:m.inReplyTo});
      }
    };
    safeTotals.set(path,total);
    accept(first,1);
    for(let page=2;page<=pages;page++)accept(await search(page),page);
  }
  const after=await inventory();
  requireValid(after.size===totals.size&&[...totals].every(([path,n])=>after.get(path)===n));
  requireValid(!rows.some(m=>m.path==='INBOX'&&m.uid===54));
  const inspect=indexSnapshot(rows,safeTotals);
  if(validateHeaders)validateHeaders(metadata,inspect);
  requireValid(Date.now()-capturedAt<=60000);
  return {rows,totals:safeTotals,capturedAt,resourceId,complete:true};
}
