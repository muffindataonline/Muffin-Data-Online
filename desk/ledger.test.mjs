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
