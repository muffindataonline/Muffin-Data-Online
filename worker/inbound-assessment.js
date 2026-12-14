// Private, read-only preflight. This result cannot grant a reservation or an approval.
import {authorized} from './private-dispatch-queue.js';
import {verifiedCrmSnapshot,sameSuppressionMailbox} from './outreach-governance.js';
import {checkInboxCrmLink} from './hostinger-intake.js';
import {sha256} from './mail-http.js';
import {proposal} from '../desk/triage.mjs';

const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const whereAlias=(col)=>sameSuppressionMailbox(col,'i.sender_email');
const domain="substr(i.sender_email,instr(i.sender_email,'@')+1)";
export const assessmentSQL=`SELECT
    i.sender_email, c.classification,
    EXISTS(SELECT 1 FROM email_suppressions s WHERE s.status IN ('active','pending_reverification')
      AND ((s.scope='email' AND ${whereAlias('s.email_norm')}) OR (s.scope='domain' AND s.domain_norm=${domain}))) AS suppressed,
    EXISTS(SELECT 1 FROM hostinger_thread_replies r WHERE r.message_digest=i.message_digest
      OR r.inbox_uid=i.inbox_uid OR ${whereAlias('r.recipient')}) AS previous,
    EXISTS(SELECT 1 FROM crm_duplicate_review d WHERE d.status IN ('open','confirmed_duplicate','merged_manually')
      AND ((d.match_type='domain' AND d.match_key=${domain}) OR (d.match_type='email' AND ${whereAlias('d.match_key')}))) AS duplicate,
    EXISTS(SELECT 1 FROM crm_lead_links x WHERE x.email<>i.sender_email
      AND (x.hubspot_contact_id=c.hubspot_contact_id OR ${whereAlias('x.email')})) AS collision
  FROM hostinger_inbox_messages i JOIN crm_lead_links c ON c.email=i.sender_email AND c.inbox_uid=i.inbox_uid
  WHERE i.message_digest=?1 AND i.inbox_uid=?2 AND i.inbox_uid<>54
    AND julianday(c.verified_at) BETWEEN julianday(i.received_at) AND julianday(?3)`;

export async function assessInbound(env,key,input,now){
  if(key===env.PRIVATE_REPORT_KEY||!authorized(key,env.PRIVATE_MONITOR_KEY)||key===env.PRIVATE_DISPATCH_KEY||
    key===env.OUTREACH_TRANSPORT_KEY)return 'unauthorized';
  if(env.MONITOR_ASSESSMENT_ENABLED!=='true'||!env.DB||env.APP_ENV!=='production')return 'disabled';
  try{
    const {uid,digest,senderHash,category,previewHash}=input;
    if(Object.keys(input).sort().join()!=='category,digest,previewHash,senderHash,uid'||
       !Number.isSafeInteger(uid)||uid<=0||uid===54||uid>4294967295||
       ![senderHash,previewHash,digest,env.CLOSED_ID_HASH].every(hex)||digest===env.CLOSED_ID_HASH||
       typeof category!=='string'||!proposal(category)||previewHash!==await sha256(proposal(category)))return 'invalid';
    const row=await env.DB.prepare(assessmentSQL).bind(digest,uid,now).first();
    if(!row||row.classification!=='genuine'||senderHash!==await sha256(row.sender_email))return 'unmatched';
    if(row.suppressed!==0)return 'suppressed';
    if(row.previous!==0||row.duplicate!==0||row.collision!==0)return 'conflict';
    if(!await verifiedCrmSnapshot(env.DB,now))return 'checkpoint_required';
    if(await checkInboxCrmLink(env.DB,env,digest)!=='link_verified')return 'unmatched';
    // CRM identity and local absence of suppression do not establish legal permission.
    return 'evidence_required';
  }catch{return 'unavailable'}
}

export const reportSQL=`SELECT
  (SELECT count(*) FROM crm_lead_links) mapped,
  (SELECT count(*) FROM hostinger_thread_replies WHERE state='reconciled_sent') +
    (SELECT count(*) FROM outreach_ledger WHERE state='reconciled_sent') reconciled,
  (SELECT count(*) FROM hostinger_thread_replies WHERE state NOT IN ('reconciled_sent','reconciled_not_sent')) +
    (SELECT count(*) FROM outreach_ledger WHERE state NOT IN ('reconciled_sent','reconciled_not_sent')) unresolved,
  (SELECT count(*) FROM email_suppressions WHERE status IN ('active','pending_reverification')) activeHolds,
  (SELECT count(*) FROM crm_duplicate_review WHERE status='open') duplicateReviews,
  (SELECT unixepoch(verified_at) FROM crm_evidence_checkpoint WHERE checkpoint_id=1) checkpointSeconds`;
export async function deskReport(env,key){
  if(!authorized(key,env.PRIVATE_REPORT_KEY)||env.APP_ENV!=='production'||env.DESK_REPORT_ENABLED!=='true'||
     [env.PRIVATE_MONITOR_KEY,env.PRIVATE_DISPATCH_KEY,env.OUTREACH_TRANSPORT_KEY].includes(key))return null;
  try{return await env.DB.prepare(reportSQL).first()}catch{return null}
}
