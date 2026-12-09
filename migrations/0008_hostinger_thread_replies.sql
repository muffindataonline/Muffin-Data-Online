-- One reviewed reply per immutable source identity, using the same global
-- reservation gate as cold outreach. This table does not create CRM contacts.
CREATE TABLE IF NOT EXISTS hostinger_thread_replies (
  reply_id TEXT PRIMARY KEY,
  message_digest TEXT NOT NULL UNIQUE REFERENCES hostinger_inbox_messages(message_digest),
  inbox_uid INTEGER NOT NULL UNIQUE CHECK (inbox_uid > 0),
  source_message_id TEXT NOT NULL UNIQUE,
  source_content_hash TEXT NOT NULL CHECK (length(source_content_hash) = 64),
  recipient TEXT NOT NULL COLLATE NOCASE,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  consent_ref TEXT NOT NULL,
  lawful_basis_ref TEXT NOT NULL,
  approved_at TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN (
    'approved','reserved','sending','accepted','ambiguous','failed','expired',
    'reconciled_sent','reconciled_not_sent'
  )),
  expires_at TEXT,
  updated_at TEXT NOT NULL,
  proof TEXT
);

CREATE INDEX IF NOT EXISTS ix_hostinger_reply_state ON hostinger_thread_replies(state);

CREATE TRIGGER IF NOT EXISTS hostinger_reply_immutable_approval
BEFORE UPDATE OF reply_id, message_digest, inbox_uid, source_message_id, source_content_hash,
                 recipient, subject, body, consent_ref, lawful_basis_ref, approved_at
ON hostinger_thread_replies
BEGIN
  SELECT RAISE(ABORT, 'hostinger_reply_approval_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS hostinger_reply_holds_cold_reservations
BEFORE INSERT ON outreach_ledger WHEN NEW.state = 'reserved' AND EXISTS (
  SELECT 1 FROM hostinger_thread_replies
  WHERE state IN ('reserved','sending','accepted','ambiguous','failed','expired')
)
BEGIN
  SELECT RAISE(ABORT, 'hostinger_reply_is_unresolved');
END;

CREATE TRIGGER IF NOT EXISTS hostinger_reply_update_send_gate
AFTER UPDATE OF state ON hostinger_thread_replies
WHEN NEW.state IN ('reserved','sending','accepted','reconciled_sent') AND OLD.state <> NEW.state
BEGIN
  UPDATE outreach_send_gate
     SET last_send_at = max(coalesce(last_send_at, NEW.updated_at), NEW.updated_at),
         last_outreach_id = NEW.reply_id, updated_at = NEW.updated_at
   WHERE gate_id = 1;
END;
