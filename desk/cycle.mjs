import {randomUUID} from 'node:crypto';

// A missed slot is recovered by the next complete snapshot. Per-message claims
// remain authoritative even if a runtime dies after a provider read.
export async function runCycle(db,slot,work){
  if(!db||!Number.isSafeInteger(slot)||slot%900000!==0)throw Error('Invalid monitor slot');
  const token=randomUUID();
  const expire=await db.prepare("UPDATE monitor_attempt SET state='expired',finished=unixepoch() WHERE state='running' AND started<=unixepoch()-1800 AND slot<=?")
    .bind(slot).run();
  if(!expire.success)throw Error('Monitor lease unavailable');
  const claim=await db.prepare("INSERT INTO monitor_attempt(token,slot,state) SELECT ?,?,'running' WHERE NOT EXISTS(SELECT 1 FROM monitor_run WHERE slot>=?) ON CONFLICT DO NOTHING RETURNING token")
    .bind(token,slot,slot).first();
  if(!claim)return 'skipped';
  let state='failed';
  try{
    await work();
    if(!await db.prepare('SELECT slot FROM monitor_run WHERE slot=?').bind(slot).first())throw Error('Missing checkpoint');
    state='complete';
    return state;
  }finally{
    const saved=await db.prepare("UPDATE monitor_attempt SET state=?,finished=unixepoch() WHERE token=? AND state='running' RETURNING token")
      .bind(state,token).first();
    if(!saved)throw Error('Monitor ownership lost');
  }
}
