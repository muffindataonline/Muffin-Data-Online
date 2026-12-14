import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {approvalLedger} from './ledger.mjs';
const key='a'.repeat(64),fp='b'.repeat(64),id=createHash('sha256').update(key).digest('hex');
function setup(protectedRow=0,age=0) {
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('ledger.sql',import.meta.url),'utf8'));
  db.prepare("INSERT INTO desk_operation VALUES(?,?,'operator','reviewer',unixepoch()-?,unixepoch()-?+60,?,'approved',NULL,NULL,NULL,NULL,NULL)").run(id,fp,age,age,protectedRow);
  const ledger=approvalLedger({prepare:sql=>({bind:(...args)=>({first:async()=>db.prepare(sql).get(...args)})})});
  return {ledger,db,claim:()=>ledger.consume(key,fp,'operator')};
}
test('one SQL claim and no reset after ambiguous submission',async()=>{
  const {db,ledger,claim}=setup();
  assert.equal((await Promise.all(Array.from({length:20},claim))).filter(Boolean).length,1);
  await ledger.finish(id,'held');
  assert.throws(()=>db.exec("UPDATE desk_operation SET state='approved'"));
  assert.equal(await claim(),null);
  db.close();
});
test('reject protected, expired, mismatched and revoked operations',async()=>{
  for(const params of [[1,0],[0,80],[0,-80]]){
    const {db,claim}=setup(...params);assert.equal(await claim(),null);db.close();
  }
  const {db,ledger,claim}=setup();
  assert.equal(await ledger.consume(key,fp,'other'),null);
  assert.equal(await ledger.consume(key,id,'operator'),null);
  db.exec("UPDATE desk_operation SET state='revoked'");
  assert.equal(await claim(),null);db.close();
});
test('two actors race for the same thread, one immutable hold across approvals',async()=>{
  const {db,ledger,claim}=setup();
  db.prepare("INSERT INTO desk_operation SELECT ?,?,'business',reviewer_sub,approved_at,expires_at,protected,state,NULL,NULL,NULL,NULL,NULL FROM desk_operation")
    .run(createHash('sha256').update('c'.repeat(64)).digest('hex'),'d'.repeat(64));
  const claims=await Promise.all([claim(),ledger.consume('c'.repeat(64),'d'.repeat(64),'business')]);
  const op={uid:7,draftUid:2,priorHash:fp,consentHash:'1'.repeat(64),basisHash:'2'.repeat(64)};
  const hold=(x,i)=>ledger.holdReview(x.id,i?'business':'operator','e'.repeat(64),op);
  assert.equal((await Promise.all(claims.map(hold))).filter(Boolean).length,1);
  assert.throws(()=>db.exec("DELETE FROM desk_review_hold"));
  assert.throws(()=>db.exec("UPDATE desk_review_hold SET source_uid=8"));
});
