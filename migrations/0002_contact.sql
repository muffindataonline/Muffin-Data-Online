-- General contact messages (from /contact)
CREATE TABLE IF NOT EXISTS contact_messages (
  id           TEXT PRIMARY KEY,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  full_name    TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT,
  organisation TEXT,
  topic        TEXT NOT NULL,
  message      TEXT NOT NULL,
  consent      INTEGER NOT NULL,
  ip_hash      TEXT,
  user_agent   TEXT,
  status       TEXT NOT NULL DEFAULT 'new',
  email_notified INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_contact_ip ON contact_messages(ip_hash, created_at);
