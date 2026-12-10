-- Approval evidence only. Reservations and outcomes remain in the existing shared gate and ledgers.
CREATE TABLE IF NOT EXISTS outreach_dispatch_approvals (
  prospect_id TEXT NOT NULL REFERENCES prospect_queue(prospect_id),
  content_sha256 TEXT NOT NULL CHECK (length(content_sha256) = 64),
  approved_at TEXT NOT NULL,
  PRIMARY KEY (prospect_id, content_sha256)
);
