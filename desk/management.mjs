// Private adapter only. Never expose this module as an HTTP route.
// Authenticated principal, operator approval ledger and provider client are trusted
// dependencies supplied by the private worker, never by a tool argument.
import { createHash } from 'node:crypto';
import { requestsStop } from '../worker/meeting-template.js';
import { draftCopy } from './provider.mjs';
import { indexSnapshot } from './thread-index.mjs';
import { readSnapshot } from './snapshot.mjs';

const mailbox = 'hello@muffindata.online';
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const folder = name => typeof name === 'string' && /^Desk-[A-Za-z0-9-]{1,40}$/.test(name);
const exact = (o, keys) => Object.keys(o).sort().join('|') === keys.split(' ').sort().join('|');
function plan(o) {
  if (!o || Object.getPrototypeOf(o) !== Object.prototype) return;
  if (o.action === 'folder' && exact(o,'action name') && folder(o.name))
    return ['/folders', {name:o.name}, 201];
  const freshEdit=o.action==='editDraft' && exact(o,'action subject text draftUid priorHash');
  const newDraft=(o.action==='newDraft' && exact(o,'action subject text')) || freshEdit;
  if (!newDraft && ((o.folder !== 'INBOX' && !(typeof o.folder==='string' && /^INBOX\.Desk-[A-Za-z0-9-]{1,40}$/.test(o.folder) && ['move','flag'].includes(o.action))) || !Number.isSafeInteger(o.uid) || o.uid < 1 ||
      o.uid > 4294967295 || o.uid === 54 || typeof o.messageId !== 'string' ||
      !/^<[^<>\s@]+@[^<>\s@]+>$/.test(o.messageId))) return;
  if (o.action==='requestReview' && o.folder==='INBOX' &&
      exact(o,'action folder uid messageId draftUid priorHash consentHash basisHash') &&
      Number.isSafeInteger(o.draftUid) && o.draftUid>0 && o.draftUid<=4294967295 &&
      [o.priorHash,o.consentHash,o.basisHash].every(h=>typeof h==='string' && /^[a-f0-9]{64}$/.test(h)) &&
      o.consentHash!==o.basisHash)
    return ['review-only',{draft:o.draftUid,consent:o.consentHash,basis:o.basisHash}];
  const editing = o.action==='editDraft' && (freshEdit || exact(o,'action folder uid messageId subject text draftUid priorHash')) &&
      Number.isSafeInteger(o.draftUid) && o.draftUid>0 && /^[a-f0-9]{64}$/.test(o.priorHash);
  if (((newDraft && !freshEdit) || editing || (o.action === 'draft' && exact(o,'action folder uid messageId subject text'))) &&
      typeof o.subject === 'string' && /^[^\r\n\0]{1,160}$/.test(o.subject) &&
      typeof o.text === 'string' && o.text.trim() && o.text.length <= 4000 && !o.text.includes('\0'))
    return [editing?'/drafts/'+o.draftUid:'/drafts', {subject:o.subject,text:o.text}, editing?200:201]; // no recipients or send
  const path = '/folders/'+encodeURIComponent(o.folder)+'/messages';
  if (o.action === 'move' && exact(o,'action folder uid messageId target') && (folder(o.target) || o.target==='INBOX') && (o.target==='INBOX'?'INBOX':'INBOX.'+o.target)!==o.folder)
    return [path+'/'+o.uid+'/move',{targetFolder:o.target==='INBOX'?'INBOX':'INBOX.'+o.target},204];
  if (o.action === 'flag' && exact(o,'action folder uid messageId flag set') &&
      ['\\Seen','\\Flagged'].includes(o.flag) && typeof o.set === 'boolean')
    return [path+'/flags',{uids:[o.uid],[o.set?'addFlags':'removeFlags']:[o.flag]},200];
}

export async function manage(deps, assertion, operation, approval) {
  let claim;
  try {
    const {config, verify, provider, ledger} = deps;
    if (config.enabled !== true || !config.managementAudience ||
        !config.readerAudience || config.managementAudience === config.readerAudience ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(config.resourceId || '') ||
        !/^[a-z0-9._+-]+@[a-z0-9.-]+$/.test(config.delegate || '') ||
        typeof approval !== 'string' || !/^[a-f0-9]{64}$/.test(approval)) return 'denied';
    const o = structuredClone(operation);
    const req = plan(o);
    if (!req) return 'denied';
    const principal = await verify(assertion, config.managementAudience);
    if (principal?.email !== config.delegate || principal?.audience !== config.managementAudience ||
        principal?.interactive !== true || !principal?.sub) return 'denied';
    const id = config.resourceId;
    const root = 'https://api.mail.hostinger.com/api/v1';
    const base = root+'/mailboxes/'+id;
    const accounts = (await provider.get(root+'/me'))?.data?.mailboxes;
    if (!Array.isArray(accounts) || accounts.length !== 1 || accounts[0].resourceId !== id ||
        accounts[0].address !== mailbox) return 'denied';
    const review=o.action==='requestReview';
    let threadKey;
    if (o.action!=='folder') {
      // Only a trusted reader may supply the snapshot. Missing evidence denies access.
      const snapshot = deps.readSnapshot ? await deps.readSnapshot(id) : await readSnapshot(provider,id);
      const age = Date.now() - snapshot.capturedAt;
      if (snapshot.resourceId !== id || !Number.isSafeInteger(snapshot.capturedAt) ||
          age < 0 || age > 60000 || snapshot.complete !== true) return 'denied';
      const inspect = indexSnapshot(snapshot.rows,snapshot.totals);
      if (inspect('INBOX',54).state !== 'closed') return 'denied';
      if(o.action==='move' && !snapshot.totals.has(req[1].targetFolder))return 'denied';
      if (o.uid) {
      const thread = inspect(o.folder,o.uid);
      if (thread.state !== 'linked_only' ||
          !thread.nodes.some(n=>n.path===o.folder && n.uid===o.uid && n.id===o.messageId) ||
          ((review||['draft','editDraft'].includes(o.action)) && thread.sent>0)) return 'denied';
      const msg = (await provider.get(base+'/folders/'+encodeURIComponent(o.folder)+'/messages/'+o.uid))?.data;
      if (msg?.uid !== o.uid || msg.path !== o.folder || msg.messageId !== o.messageId) return 'denied';
      if(review){
        // Only a single unambiguous inbound message can enter review.
        const recipient=msg.from?.address?.toLowerCase();
        if(thread.nodes.length!==1 || msg.inReplyTo!==null || !recipient || recipient===mailbox ||
           !/^[^@\\,;<>\s]+@[^@\\,;<>\s]+$/.test(recipient) ||
           msg.to?.length!==1 || msg.to[0].address.toLowerCase()!==mailbox ||
           msg.cc?.length!==0 || msg.bcc?.length!==0 ||
           [msg.replyTo].flat().some(x=>x && x.address?.toLowerCase()!==recipient) ||
           typeof msg.subject!=='string'||!msg.subject.trim()||/[\r\n]/.test(msg.subject))return 'denied';
        const source=(await provider.get(base+'/folders/INBOX/messages/'+o.uid+'/text')).data;
        if(typeof source.text!=='string'||!source.text.trim()||source.truncated===true||
           requestsStop(source.text)||/\b(?:unsubscribe|stop|opt[ -]?out|do not contact)\b/i.test(source.text))return 'denied';
        threadKey=sha([mailbox,o.messageId]);
        req[1].source=sha([recipient,msg.subject,source.text]);
        req[1].subject='Re: '+msg.subject.replace(/^(?:re:\s*)+/i,'');
      }
      }
      if(o.action==='editDraft'||review){
        const prior=inspect('INBOX.Drafts',o.draftUid);
        if(prior.state!=='linked_only'||prior.nodes.length!==1 ||
           !await ledger.owns(principal.sub,o.draftUid,o.priorHash,o.messageId||null))return 'denied';
        const copy=await draftCopy(provider,base,o.draftUid);
        if(sha(copy)!==o.priorHash)return 'denied';
        if(review && (copy.subject!==req[1].subject ||
          !/^(?:Hello [\p{L} '-]{1,48},\n\n)?Thanks for your enquiry\. Would you be open to a founder-led call\? Please share your preferred date, time and timezone\. Reply STOP to opt out\.$/u.test(copy.text)))return 'denied';
      }
    }
    const [suffix,body,expected] = req;
    const fingerprint = sha([principal.sub,principal.email,mailbox,id,o.folder || null,o.uid || null,o.messageId || null,...(o.priorHash?[o.priorHash]:[]),suffix,body]);
    if(deps.previewOnly===true) return {fingerprint};
    // Must atomically verify fresh independent approval for this fingerprint,
    // check protected threads and consume once. In-flight claims cannot expire into retry.
    claim = await ledger.consume(approval, fingerprint, principal.sub);
    if (claim?.fingerprint !== fingerprint || claim?.consumed !== true || !claim?.id) return 'denied';
    if(review){
      if(!await ledger.holdReview(claim.id,principal.sub,threadKey,o))throw Error('conflicting review');
      await ledger.finish(claim.id,'held');
      return {state:'held_for_review',authorized:false};
    }
    const write=o.action==='editDraft'?provider.put:provider.post;
    const response = await write(base+suffix,body,{redirect:'error',retries:0});
    const state = response?.status === expected ? 'submitted' : 'held';
    if (state==='submitted' && suffix.startsWith('/drafts')) {
      if(response.data?.folder!=='INBOX.Drafts')throw Error('unconfirmed');
      const copy=await draftCopy(provider,base,response.data.uid);
      if(copy.text!==body.text.replace(/\r\n/g,'\n')||copy.subject!==body.subject) throw Error('mismatch');
      const receipt={uid:copy.uid,hash:sha(copy),source:sha(o.messageId||null)};
      await ledger.finish(claim.id,state,receipt);
      if(deps.returnReceipt===true) return {state:'verified',draftUid:receipt.uid,priorHash:receipt.hash};
    } else await ledger.finish(claim.id,state);
    return state;
  } catch {
    if (claim?.id) {
      try { await deps.ledger.finish(claim.id,'held'); } catch {}
      return 'held';
    }
    return 'denied';
  }
}
