/**
 * Minimal D1-compatible shim over Node's built-in `node:sqlite`.
 * Requires Node >= 22.5 (node:sqlite is built in — no npm install, zero cost).
 *
 * Implements the subset of the D1 API used by outreach-governance.js:
 *   db.prepare(sql).bind(...).all() / .first() / .run()
 *   db.batch([...statements])
 *   db.exec(sql)
 */
import { DatabaseSync } from 'node:sqlite';

class ShimStatement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params) {
    return new ShimStatement(this.db, this.sql, params);
  }

  _params(extra) {
    return extra.length ? extra : this.params;
  }

  all(...extra) {
    const rows = this.db.prepare(this.sql).all(...this._params(extra));
    return { results: rows, success: true, meta: { changes: 0 } };
  }

  first(...extra) {
    const row = this.db.prepare(this.sql).get(...this._params(extra));
    return row ?? null;
  }

  run(...extra) {
    const r = this.db.prepare(this.sql).run(...this._params(extra));
    return {
      success: true,
      meta: { changes: Number(r.changes ?? 0), last_row_id: Number(r.lastInsertRowid ?? 0) },
    };
  }
}

export class ShimD1 {
  constructor() {
    this.raw = new DatabaseSync(':memory:');
    this.raw.exec('PRAGMA foreign_keys = ON;');
  }

  prepare(sql) {
    return new ShimStatement(this.raw, sql);
  }

  exec(sql) {
    this.raw.exec(sql);
    return { count: 0, duration: 0 };
  }

  async batch(statements) {
    this.raw.exec('BEGIN');
    try {
      const results = statements.map((stmt) => stmt.run());
      this.raw.exec('COMMIT');
      return results;
    } catch (error) {
      this.raw.exec('ROLLBACK');
      throw error;
    }
  }

  close() {
    this.raw.close();
  }
}

/** A D1 stand-in that always throws — used to prove fail-closed behaviour. */
export class BrokenD1 {
  prepare() {
    throw new Error('d1_unavailable');
  }
  exec() {
    throw new Error('d1_unavailable');
  }
  async batch() {
    throw new Error('d1_unavailable');
  }
}
