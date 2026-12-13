import {createHash} from 'node:crypto';

export function approvalLedger(db) {
  return {
    async consume(approval, fingerprint, operator) {
      const hash=createHash('sha256').update(approval).digest('hex');
      const row=await db.prepare(`UPDATE desk_operation
        SET state='claimed',claimed_at=unixepoch()
        WHERE approval_hash=? AND fingerprint=? AND operator_sub=?
          AND protected=0 AND state='approved'
          AND approved_at<=unixepoch() AND expires_at>unixepoch()
        RETURNING approval_hash AS id,fingerprint`).bind(hash,fingerprint,operator).first();
      return row ? {...row,consumed:true} : null;
    },
    async owns(sub,uid,hash,messageId) {
      const source=createHash('sha256').update(JSON.stringify(messageId)).digest('hex');
      return !!await db.prepare(`SELECT 1 FROM desk_operation WHERE state='submitted'
        AND operator_sub=? AND draft_uid=? AND draft_hash=? AND source_hash=?`).bind(sub,uid,hash,source).first();
    },
    async finish(id,state,copy) {
      if (!['held','submitted'].includes(state)) throw Error('invalid state');
      const row=await db.prepare(`UPDATE desk_operation SET state=?,finished_at=unixepoch(),draft_uid=?,draft_hash=?,source_hash=?
        WHERE approval_hash=? AND state='claimed' RETURNING state`).bind(state,copy?.uid??null,copy?.hash??null,copy?.source??null,id).first();
      if(row?.state!==state) throw Error('hold for reconciliation');
    }
  };
}
