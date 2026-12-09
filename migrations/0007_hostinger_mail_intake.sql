-- Webhook requests are signals. Mailbox reads supply authoritative identity.
CREATE TABLE IF NOT EXISTS hostinger_webhook_hints (
  body_digest TEXT PRIMARY KEY CHECK (length(body_digest) = 64),
  received_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS hostinger_webhook_received_idx ON hostinger_webhook_hints (received_at);

CREATE TABLE IF NOT EXISTS hostinger_inbox_messages (
  message_digest TEXT PRIMARY KEY CHECK (length(message_digest) = 64),
  inbox_uid INTEGER NOT NULL CHECK (inbox_uid > 0),
  sender_email TEXT NOT NULL COLLATE NOCASE,
  received_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hostinger_dispatch_intents (
  outreach_id TEXT PRIMARY KEY,
  recipient TEXT NOT NULL
);

-- Record the exact recipient in the transaction that claims this send.
CREATE TRIGGER IF NOT EXISTS hostinger_pin_dispatch_recipient
AFTER UPDATE OF state ON outreach_ledger
WHEN OLD.state = 'reserved' AND NEW.state = 'sending'
BEGIN
  INSERT INTO hostinger_dispatch_intents (outreach_id, recipient)
    SELECT NEW.outreach_id, business_email_norm FROM prospect_queue
    WHERE prospect_id = NEW.prospect_id;
END;
