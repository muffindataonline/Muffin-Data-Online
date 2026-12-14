import { readBoundedJson } from '../worker/mail-http.js';

const origin='https://api.mail.hostinger.com/api/v1';
export function mailClient(id,token,transport=fetch) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id||'') || !token || /\s/.test(token)) throw Error('configuration');
  const base=origin+'/mailboxes/'+id;
  async function request(method,url,body) {
    const path=url.slice(base.length);
    const safeSearch=method==='POST'&&(/^\/folders\/[\w.%~-]+\/messages\/search\?page=\d+&perPage=100&sort=-uid$/.test(path)&&body?.uid==='1:53,55:*');
    if (!(url===origin+'/me' && method==='GET') && (!url.startsWith(base+'/') ||
        /(?:\.\.|%2f|%5c|%2e|[\x00-\x20\\#])/i.test(path) ||
        !(method==='GET' && /^\/folders(?:\/[\w.%~-]+\/messages(?:\?page=\d+&perPage=100&sort=-uid|\/\d+(?:\/text)?)?)?$/.test(path) ||
          safeSearch ||
          method==='POST' && /^\/(?:drafts|folders|folders\/[\w.%~-]+\/messages\/(?:flags|\d+\/move))$/.test(path) ||
          method==='PUT' && /^\/drafts\/\d+$/.test(path)))) throw Error('unsupported route');
    const res=await transport(url,{method,redirect:'error',signal:AbortSignal.timeout(5000),
      headers:{authorization:'Bearer '+token,accept:'application/json','content-type':'application/json'},
      body:body===undefined?undefined:JSON.stringify(body)});
    if (!res.ok) throw Error('provider failure');
    if(method==='GET') return (await readBoundedJson(res.body,2*1024*1024)).parse();
    const parsed=(method==='POST'&&path.includes('/messages/search?'))?(await readBoundedJson(res.body,2*1024*1024)).parse():null;
    const data=path.startsWith('/drafts')?(await readBoundedJson(res.body)).parse().data:parsed?.data??null;
    return {status:res.status,data,pagination:parsed?.pagination};
  }
  return {base,get:url=>request('GET',url),post:(url,data)=>request('POST',url,data),
    put:(url,data)=>request('PUT',url,data)};
}

export async function draftCopy(provider,base,uid) {
  if(!Number.isSafeInteger(uid)||uid<1) throw Error('invalid draft');
  const url=base+'/folders/INBOX.Drafts/messages/'+uid;
  const m=(await provider.get(url)).data;
  if(m.uid!==uid||m.path!=='INBOX.Drafts'||!m.messageId||m.inReplyTo||
    ![m.to,m.cc,m.bcc,m.attachments].every(a=>Array.isArray(a)&&a.length===0))
    throw Error('unexpected draft');
  const body=(await provider.get(url+'/text')).data;
  if(typeof body.text!=='string'||body.html||body.truncated===true) throw Error('unexpected content');
  return {uid,messageId:m.messageId,subject:m.subject,text:body.text.replace(/\r\n/g,'\n')};
}
