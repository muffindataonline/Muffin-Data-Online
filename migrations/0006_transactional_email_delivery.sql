-- Transactional delivery evidence is separate from commercial outreach data.
CREATE TABLE IF NOT EXISTS transactional_email_receipts (
  provider_id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES submissions(id),
  purpose TEXT NOT NULL CHECK (purpose IN ('team','ack')),
  accepted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (submission_id, purpose)
);

CREATE TABLE IF NOT EXISTS transactional_email_events (
  event_id TEXT PRIMARY KEY,
  provider_id TEXT,
  event_type TEXT NOT NULL,
  occurred_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactional_email_events_provider
  ON transactional_email_events(provider_id, occurred_at);
