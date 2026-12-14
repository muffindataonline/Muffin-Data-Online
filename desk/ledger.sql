-- Isolated management database only. The gateway cannot issue approvals.
-- desk_schema_meta is the explicit version marker for this isolated-only SQL schema.
CREATE TABLE desk_schema_meta (
  version INTEGER PRIMARY KEY NOT NULL CHECK(version=1)
) STRICT;
INSERT INTO desk_schema_meta(version) VALUES (1);

CREATE TABLE desk_operation (
  approval_hash TEXT PRIMARY KEY NOT NULL CHECK(length(approval_hash)=64),
  fingerprint TEXT NOT NULL UNIQUE CHECK(length(fingerprint)=64),
  operator_sub TEXT NOT NULL CHECK(length(operator_sub)>0),
  reviewer_sub TEXT NOT NULL CHECK(length(reviewer_sub)>0 AND reviewer_sub<>operator_sub),
  approved_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL CHECK(expires_at>approved_at AND expires_at<=approved_at+600),
  protected INTEGER NOT NULL DEFAULT 1 CHECK(protected IN (0,1)),
  state TEXT NOT NULL DEFAULT 'approved' CHECK(state IN ('approved','revoked','claimed','held','submitted')),
  claimed_at INTEGER,
  finished_at INTEGER,
  draft_uid INTEGER, draft_hash TEXT, source_hash TEXT
) STRICT;
CREATE TRIGGER desk_guard BEFORE UPDATE ON desk_operation
WHEN NOT ((OLD.state='approved' AND NEW.state IN ('revoked','claimed'))
       OR (OLD.state='claimed' AND NEW.state IN ('held','submitted')))
 OR OLD.fingerprint<>NEW.fingerprint OR OLD.approval_hash<>NEW.approval_hash
 OR OLD.operator_sub<>NEW.operator_sub OR OLD.reviewer_sub<>NEW.reviewer_sub
 OR OLD.approved_at<>NEW.approved_at OR OLD.expires_at<>NEW.expires_at OR OLD.protected<>NEW.protected
BEGIN SELECT RAISE(ABORT,'invalid transition'); END;
CREATE TABLE desk_event (
  trace TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL,
  state TEXT NOT NULL, at INTEGER NOT NULL DEFAULT(unixepoch()),
  PRIMARY KEY(trace,state)
) STRICT;
CREATE TRIGGER immutable_event BEFORE UPDATE ON desk_event
BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER retain_event BEFORE DELETE ON desk_event
BEGIN SELECT RAISE(ABORT,'retained'); END;
-- Immutable review intake. Never read by a sender or a reservation job.
CREATE TABLE desk_review_hold (
  thread_hash TEXT PRIMARY KEY NOT NULL CHECK(length(thread_hash)=64),
  approval_hash TEXT UNIQUE NOT NULL REFERENCES desk_operation(approval_hash),
  source_uid INTEGER NOT NULL CHECK(source_uid>0 AND source_uid<>54),
  draft_uid INTEGER NOT NULL CHECK(draft_uid>0),
  draft_hash TEXT NOT NULL CHECK(length(draft_hash)=64),
  consent_hash TEXT NOT NULL CHECK(length(consent_hash)=64),
  basis_hash TEXT NOT NULL CHECK(length(basis_hash)=64 AND basis_hash<>consent_hash),
  received_at INTEGER NOT NULL DEFAULT(unixepoch())
) STRICT;
CREATE TRIGGER freeze_hold BEFORE UPDATE ON desk_review_hold
BEGIN SELECT RAISE(ABORT,'review hold'); END;
CREATE TRIGGER keep_hold BEFORE DELETE ON desk_review_hold
BEGIN SELECT RAISE(ABORT,'review hold'); END;
