// Private RPC only. Deploy separately, with a distinct SQLite namespace per environment.
import { DurableObject } from "cloudflare:workers";

export class ProbeNonces extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS claims (digest TEXT PRIMARY KEY, until_sec INTEGER NOT NULL) WITHOUT ROWID");
  }

  async claim(environment, digest, stamp) {
    if (!["development", "staging"].includes(environment) || environment !== this.env.PROBE_ENV ||
        typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest) || !Number.isSafeInteger(stamp)) return false;
    const store = this.ctx.storage;
    const now = Math.floor(Date.now() / 1000);
    if (stamp > now + 5 || stamp < now - 30) return false;
    // No await between pruning and exclusive insert. A lost reply burns the claim.
    const accepted = store.transactionSync(() => {
      store.sql.exec("DELETE FROM claims WHERE until_sec < ?", now);
      if (store.sql.exec("SELECT count(*) AS n FROM claims").one().n >= 256) return false;
      return store.sql.exec("INSERT OR IGNORE INTO claims VALUES (?, ?)", digest, stamp + 40).rowsWritten === 1;
    });
    if (!accepted) return false;
    if (await store.getAlarm() === null) await store.setAlarm((now + 46) * 1000);
    return true;
  }

  async alarm() {
    const { storage } = this.ctx;
    storage.sql.exec("DELETE FROM claims WHERE until_sec < ?", Math.floor(Date.now() / 1000));
    const next = storage.sql.exec("SELECT min(until_sec) AS expiry FROM claims").one().expiry;
    if (next !== null) await storage.setAlarm((next + 1) * 1000);
  }
}

export default { fetch() { return new Response(null, { status: 404 }); } };
