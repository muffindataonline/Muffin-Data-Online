-- Unified storage for all website forms (Nov 2026 relaunch):
-- kind = sell | evaluation | partner | ai-developer | contact
-- Older tables (quotes, referrals, contact_messages) are kept for historical records.
CREATE TABLE IF NOT EXISTS submissions (
  id             TEXT PRIMARY KEY,
  kind           TEXT NOT NULL,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  full_name      TEXT,
  email          TEXT NOT NULL,
  company        TEXT,
  country        TEXT,
  industry       TEXT,
  payload        TEXT NOT NULL,          -- full validated submission as JSON
  ip_hash        TEXT,
  user_agent     TEXT,
  status         TEXT NOT NULL DEFAULT 'new',   -- new | reviewing | nda | evaluating | proposal | agreed | declined | closed
  email_notified INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_submissions_created ON submissions(created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_kind ON submissions(kind, created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_ip ON submissions(ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_company ON submissions(company);
