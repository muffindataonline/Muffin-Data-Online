-- Quote requests from /get-a-quote
CREATE TABLE IF NOT EXISTS quotes (
  id               TEXT PRIMARY KEY,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  team_size        TEXT NOT NULL,
  years_of_history TEXT NOT NULL,
  stage            TEXT NOT NULL,
  industry         TEXT NOT NULL,
  tools            TEXT NOT NULL,  -- JSON array of tool ids
  full_name        TEXT NOT NULL,
  email            TEXT NOT NULL,
  company          TEXT NOT NULL,
  role             TEXT,
  phone            TEXT NOT NULL,
  website          TEXT,
  country          TEXT NOT NULL,
  message          TEXT,
  estimate         TEXT,
  consent          INTEGER NOT NULL,
  ip_hash          TEXT,
  user_agent       TEXT,
  status           TEXT NOT NULL DEFAULT 'new',
  email_notified   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_quotes_created ON quotes(created_at);
CREATE INDEX IF NOT EXISTS idx_quotes_ip ON quotes(ip_hash, created_at);
