-- Isolated monitoring ledger only. No sending capabilities.
CREATE TABLE monitor_item(
  digest TEXT PRIMARY KEY NOT NULL, folder TEXT NOT NULL, uid INTEGER NOT NULL,
  message_id TEXT NOT NULL, thread_digest TEXT NOT NULL, category TEXT NOT NULL,
  sent_count INTEGER NOT NULL, crm TEXT NOT NULL, disposition TEXT NOT NULL,
  observed_at INTEGER NOT NULL, lease_until INTEGER NOT NULL, lease TEXT NOT NULL, preview TEXT,
  CHECK(preview IS NULL OR disposition='draft_review'),
  CHECK(folder='INBOX' AND uid>0 AND uid<>54),
  CHECK(disposition IN ('checking','blocked','manual','suppression_review','draft_review'))
) STRICT;
CREATE TABLE monitor_run(
  slot INTEGER PRIMARY KEY, ist TEXT NOT NULL, inspected INTEGER NOT NULL,
  held INTEGER NOT NULL, processed INTEGER NOT NULL
) STRICT;
