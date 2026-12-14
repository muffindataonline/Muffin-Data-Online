// Private management preflight. Inject only the trusted read client, never a tool parameter.
// No individual message bodies, user-provided URLs, write methods or persisted mailbox data.
import {indexSnapshot} from './thread-index.mjs';
const requireValid = ok => { if (!ok) throw Error('metadata snapshot unavailable'); };
export async function readSnapshot(provider, resourceId, validateHeaders) {
  requireValid(typeof resourceId==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(resourceId));
  const capturedAt=Date.now();
  const root='https://api.mail.hostinger.com/api/v1';
  const read=async url=>{
    requireValid(Date.now()-capturedAt<=60000);
    return provider.get(url,{redirect:'error',retries:0});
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
  const totals=await inventory(), rows=[], metadata=[];
  // Validate the complete folder set before constructing any folder URL.
  indexSnapshot([],new Map([...totals.keys()].map(path=>[path,0])));
  let budget=36;
  for(const [path,total] of totals) {
    const pages=Math.ceil(total/100);
    for(let page=1;page<=pages;page++) {
      requireValid(--budget>=0);
      const url=base+'/'+encodeURIComponent(path)+'/messages?page='+page+'&perPage=100&sort=-uid';
      const {data,pagination:p}=await read(url);
      requireValid(p?.page===page && p.perPage===100 && p.total===total && p.totalPages===pages &&
        Array.isArray(data) && data.length===Math.min(100,total-(page-1)*100));
      for(const m of data) {
        requireValid(m.path===path && Object.hasOwn(m,'inReplyTo'));
        if(validateHeaders) metadata.push(m);
        rows.push({path,uid:m.uid,id:m.messageId,parent:m.inReplyTo});
      }
    }
  }
  const after=await inventory();
  requireValid(after.size===totals.size && [...totals].every(([path,n])=>after.get(path)===n));
  const inspect=indexSnapshot(rows,totals);
  if(validateHeaders) validateHeaders(metadata,inspect);
  requireValid(Date.now()-capturedAt<=60000);
  return {rows,totals,capturedAt,resourceId,complete:true};
}
