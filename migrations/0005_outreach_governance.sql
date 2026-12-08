-- =====================================================================
-- Muffin Data — Outreach Governance Migration 0005
-- Cloudflare D1. Existing website and CRM tables are left intact.
--
-- Renamed from 0002_outreach_governance.sql on 2026-12-08.
-- `0002_contact.sql` is already applied in production, so the 0002 prefix
-- was misleading. This file is 0005 because 0001_init, 0002_contact,
-- 0003_quotes and 0004_submissions are already recorded in d1_migrations.
--
-- Additive only. Creates no changes to existing tables
-- (submissions, crm_lead_links, contact_messages, enquiries, quotes, referrals).
-- Apply with:  wrangler d1 migrations apply muffin-data-db --remote
-- Rollback:    rollbacks/0005_outreach_governance_rollback.sql
--              (kept OUTSIDE migrations/ so wrangler can never apply it forward)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Centralized suppression register
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_suppressions (
  suppression_id      TEXT PRIMARY KEY,
  email_norm          TEXT,                 -- lower(trim(email)); NULL for domain scope
  domain_norm         TEXT,                 -- lower(trim(domain)); NULL for email scope
  scope               TEXT NOT NULL CHECK (scope IN ('email','domain')),
  suppression_key     TEXT NOT NULL,        -- email_norm when scope='email', domain_norm when scope='domain'
  reason              TEXT NOT NULL CHECK (reason IN (
                        'explicit_opt_out',
                        'unsubscribe_request',
                        'do_not_contact_request',
                        'spam_complaint',
                        'hard_bounce',
                        'temporary_delivery_failure',
                        'invalid_mailbox',
                        'legal_compliance_restriction',
                        'founder_requested_exclusion',
                        'duplicate_outreach_restriction',
                        'unverified_recipient',
                        'other_documented_restriction'
                      )),
  source              TEXT NOT NULL,        -- hostinger_inbox | hostinger_sent | hubspot | manual | bounce_notification | import
  evidence_ref        TEXT,                 -- message UID, HubSpot id, RFC822 Message-ID, file hash
  status              TEXT NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active','pending_reverification','released')),
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  verified_at         TEXT,
  verification_source TEXT,
  review_at           TEXT,
  released_at         TEXT,
  release_authorized_by TEXT,
  release_evidence_ref  TEXT,
  audit_ref           TEXT,
  CHECK ( (scope = 'email'  AND email_norm  IS NOT NULL AND length(email_norm)  > 3
            AND suppression_key = email_norm)
       OR (scope = 'domain' AND domain_norm IS NOT NULL AND length(domain_norm) > 3
            AND suppression_key = domain_norm) )
);

-- Idempotent imports: same (scope, key, reason) can never be inserted twice.
CREATE UNIQUE INDEX IF NOT EXISTS ux_suppressions_scope_key_reason
  ON email_suppressions(scope, suppression_key, reason);

CREATE INDEX IF NOT EXISTS ix_suppressions_email
  ON email_suppressions(email_norm, status);
CREATE INDEX IF NOT EXISTS ix_suppressions_domain
  ON email_suppressions(domain_norm, status);
CREATE INDEX IF NOT EXISTS ix_suppressions_status
  ON email_suppressions(status, reason);

-- An explicit opt-out / unsubscribe / do-not-contact / spam complaint may never
-- be released without documented authorization.
CREATE TRIGGER IF NOT EXISTS trg_suppression_no_silent_release
BEFORE UPDATE OF status ON email_suppressions
WHEN NEW.status = 'released'
 AND OLD.status IN ('active','pending_reverification')
 AND NEW.reason IN ('explicit_opt_out','unsubscribe_request','do_not_contact_request','spam_complaint')
 AND (NEW.release_authorized_by IS NULL OR NEW.release_evidence_ref IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'suppression_release_requires_documented_authorization');
END;

-- A temporary delivery failure stays blocked until independently reverified.
CREATE TRIGGER IF NOT EXISTS trg_suppression_temp_failure_requires_reverification
BEFORE UPDATE OF status ON email_suppressions
WHEN NEW.status = 'released'
 AND OLD.reason = 'temporary_delivery_failure'
 AND (NEW.verified_at IS NULL OR NEW.verification_source IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'temporary_failure_requires_independent_reverification');
END;

-- ---------------------------------------------------------------------
-- 2. Verified prospect queue
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prospect_queue (
  prospect_id                 TEXT PRIMARY KEY,
  company_name                TEXT NOT NULL,
  company_domain_norm         TEXT NOT NULL,
  official_website            TEXT,
  business_email              TEXT,
  business_email_norm         TEXT,
  country                     TEXT,
  jurisdiction                TEXT,
  prospect_category           TEXT NOT NULL CHECK (prospect_category IN (
                                'frontier_ai_lab',
                                'foundation_model_developer',
                                'ai_training_data_buyer',
                                'enterprise_data_broker',
                                'ai_evaluation_company',
                                'synthetic_data_buyer',
                                'enterprise_data_supplier',
                                'strategic_partnership_prospect'
                              )),
  business_relevance          TEXT,
  demand_evidence_type        TEXT NOT NULL DEFAULT 'none'
                                CHECK (demand_evidence_type IN ('confirmed','inferred','none')),
  contact_source_url          TEXT,
  source_verified_at          TEXT,
  contact_verification_status TEXT NOT NULL DEFAULT 'unverified'
                                CHECK (contact_verification_status IN
                                  ('unverified','published_verified','authorized_verified','failed','stale')),
  company_duplicate_status    TEXT NOT NULL DEFAULT 'unchecked'
                                CHECK (company_duplicate_status IN ('unchecked','clear','duplicate','ambiguous')),
  contact_duplicate_status    TEXT NOT NULL DEFAULT 'unchecked'
                                CHECK (contact_duplicate_status IN ('unchecked','clear','duplicate','ambiguous')),
  suppression_status          TEXT NOT NULL DEFAULT 'unchecked'
                                CHECK (suppression_status IN ('unchecked','clear','suppressed','ambiguous')),
  previous_outreach_status    TEXT NOT NULL DEFAULT 'unknown'
                                CHECK (previous_outreach_status IN
                                  ('unknown','none','contacted_no_reply','contacted_replied','active_conversation','deferred','bounced')),
  lawful_outreach_basis       TEXT,
  lawful_outreach_assessed_at TEXT,
  consent_evidence_ref        TEXT,
  consent_verified_at         TEXT,
  qualification_status        TEXT NOT NULL DEFAULT 'DISCOVERED' CHECK (qualification_status IN (
                                'DISCOVERED','RESEARCHED','VERIFIED','SCREENED','DRAFT_READY','ELIGIBLE',
                                'BLOCKED','SUPPRESSED','DUPLICATE','CONTACTED','REPLIED','DEFERRED','FAILED','MANUAL_REVIEW'
                              )),
  priority                    INTEGER NOT NULL DEFAULT 100,
  email_draft_subject         TEXT,
  email_draft_body            TEXT,
  draft_verified_at           TEXT,
  founder_authorization_status TEXT NOT NULL DEFAULT 'not_authorized'
                                CHECK (founder_authorization_status IN ('not_authorized','authorized','revoked')),
  founder_authorized_at       TEXT,
  operational_readiness_status TEXT NOT NULL DEFAULT 'not_ready'
                                CHECK (operational_readiness_status IN ('not_ready','ready','blocked')),
  last_contacted_at           TEXT,
  next_eligible_contact_at    TEXT,
  created_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  audit_ref                   TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_prospect_email
  ON prospect_queue(business_email_norm) WHERE business_email_norm IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_prospect_domain ON prospect_queue(company_domain_norm);
CREATE INDEX IF NOT EXISTS ix_prospect_status ON prospect_queue(qualification_status, priority);
CREATE INDEX IF NOT EXISTS ix_prospect_next_contact ON prospect_queue(next_eligible_contact_at);

-- Database-level enforcement of the ELIGIBLE gate. A prospect cannot reach
-- ELIGIBLE unless every mandatory evidence field is present and clean.
CREATE TRIGGER IF NOT EXISTS trg_prospect_eligible_gate_insert
BEFORE INSERT ON prospect_queue
WHEN NEW.qualification_status = 'ELIGIBLE'
BEGIN
  SELECT RAISE(ABORT, 'eligible_gate_incomplete_evidence')
  WHERE NEW.business_email_norm IS NULL
     OR NEW.contact_source_url IS NULL
     OR NEW.source_verified_at IS NULL
     OR NEW.contact_verification_status NOT IN ('published_verified','authorized_verified')
     OR NEW.company_duplicate_status <> 'clear'
     OR NEW.contact_duplicate_status <> 'clear'
     OR NEW.suppression_status <> 'clear'
     OR NEW.lawful_outreach_basis IS NULL
     OR NEW.lawful_outreach_assessed_at IS NULL
     OR NEW.email_draft_subject IS NULL OR trim(NEW.email_draft_subject) = ''
     OR NEW.email_draft_body IS NULL OR trim(NEW.email_draft_body) = ''
     OR NEW.draft_verified_at IS NULL
     OR NEW.founder_authorization_status <> 'authorized' OR NEW.founder_authorized_at IS NULL
     OR NEW.previous_outreach_status NOT IN ('none','contacted_no_reply')
     OR NEW.operational_readiness_status <> 'ready';
END;

CREATE TRIGGER IF NOT EXISTS trg_prospect_eligible_gate_update
BEFORE UPDATE ON prospect_queue
WHEN NEW.qualification_status = 'ELIGIBLE'
BEGIN
  SELECT RAISE(ABORT, 'eligible_gate_incomplete_evidence')
  WHERE NEW.business_email_norm IS NULL
     OR NEW.contact_source_url IS NULL
     OR NEW.source_verified_at IS NULL
     OR NEW.contact_verification_status NOT IN ('published_verified','authorized_verified')
     OR NEW.company_duplicate_status <> 'clear'
     OR NEW.contact_duplicate_status <> 'clear'
     OR NEW.suppression_status <> 'clear'
     OR NEW.lawful_outreach_basis IS NULL
     OR NEW.lawful_outreach_assessed_at IS NULL
     OR NEW.email_draft_subject IS NULL OR trim(NEW.email_draft_subject) = ''
     OR NEW.email_draft_body IS NULL OR trim(NEW.email_draft_body) = ''
     OR NEW.draft_verified_at IS NULL
     OR NEW.founder_authorization_status <> 'authorized' OR NEW.founder_authorized_at IS NULL
     OR NEW.previous_outreach_status NOT IN ('none','contacted_no_reply')
     OR NEW.operational_readiness_status <> 'ready';
END;

-- ---------------------------------------------------------------------
-- 3. Outreach ledger + global 60-minute send gate
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS outreach_ledger (
  outreach_id               TEXT PRIMARY KEY,
  prospect_id               TEXT NOT NULL REFERENCES prospect_queue(prospect_id),
  idempotency_key           TEXT NOT NULL UNIQUE,
  sending_workflow          TEXT NOT NULL
                              CHECK (sending_workflow = 'muffin-data-email-desk'),
  state                     TEXT NOT NULL CHECK (state IN (
                              'reserved','sending','accepted','ambiguous','failed',
                              'reconciled_sent','reconciled_not_sent','expired')),
  reservation_at            TEXT NOT NULL,
  reservation_expires_at    TEXT NOT NULL,
  send_attempt_at           TEXT,
  provider_acceptance_status TEXT,
  provider_message_ref      TEXT,
  sent_folder_verified_at   TEXT,
  final_delivery_status     TEXT,
  error_detail              TEXT,
  created_at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  audit_ref                 TEXT
);

CREATE INDEX IF NOT EXISTS ix_ledger_prospect ON outreach_ledger(prospect_id, state);
CREATE INDEX IF NOT EXISTS ix_ledger_state ON outreach_ledger(state, reservation_at);

-- Singleton gate row: enforces "one commercial email per rolling 60 minutes"
-- atomically, and blocks while any send is unreconciled.
CREATE TABLE IF NOT EXISTS outreach_send_gate (
  gate_id         INTEGER PRIMARY KEY CHECK (gate_id = 1),
  last_send_at    TEXT,
  last_outreach_id TEXT,
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

INSERT INTO outreach_send_gate (gate_id) VALUES (1)
  ON CONFLICT(gate_id) DO NOTHING;

-- The ledger write and corresponding gate update commit together.
CREATE TRIGGER IF NOT EXISTS trg_outreach_reservation_gate
AFTER INSERT ON outreach_ledger WHEN NEW.state = 'reserved'
BEGIN
  UPDATE outreach_send_gate SET last_send_at = NEW.reservation_at,
         last_outreach_id = NEW.outreach_id, updated_at = NEW.updated_at WHERE gate_id = 1;
END;

CREATE TRIGGER IF NOT EXISTS trg_outreach_outcome_gate
AFTER UPDATE OF state ON outreach_ledger
WHEN NEW.state IN ('sending','accepted','reconciled_sent','reconciled_not_sent') AND OLD.state <> NEW.state
BEGIN
  UPDATE outreach_send_gate
     SET last_send_at = CASE WHEN NEW.state = 'reconciled_not_sent' THEN NULL
                             ELSE max(last_send_at, NEW.updated_at) END,
         last_outreach_id = CASE WHEN NEW.state = 'reconciled_not_sent' THEN NULL ELSE NEW.outreach_id END,
         updated_at = NEW.updated_at
   WHERE gate_id = 1 AND last_outreach_id = NEW.outreach_id;
END;

-- ---------------------------------------------------------------------
-- 4. CRM duplicate review queue (manual review only — never auto-merge)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS crm_duplicate_review (
  review_id        TEXT PRIMARY KEY,
  match_type       TEXT NOT NULL CHECK (match_type IN ('email','domain','website','company_name')),
  match_key        TEXT NOT NULL,
  left_object_type TEXT NOT NULL,
  left_object_id   TEXT NOT NULL,
  right_object_type TEXT NOT NULL,
  right_object_id  TEXT NOT NULL,
  confidence       TEXT NOT NULL CHECK (confidence IN ('exact','probable','ambiguous')),
  status           TEXT NOT NULL DEFAULT 'open'
                     CHECK (status IN ('open','confirmed_duplicate','not_duplicate','merged_manually')),
  detected_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_at      TEXT,
  reviewed_by      TEXT,
  audit_ref        TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_crm_dup_pair
  ON crm_duplicate_review(match_type, match_key, left_object_id, right_object_id);

-- A trusted CRM sync or operator records an affirmative snapshot attestation.
-- An empty table deliberately authorizes nothing.
CREATE TABLE IF NOT EXISTS crm_evidence_checkpoint (
  checkpoint_id INTEGER PRIMARY KEY CHECK (checkpoint_id = 1),
  verified_at TEXT NOT NULL,
  snapshot_sha256 TEXT NOT NULL CHECK (length(snapshot_sha256) = 64),
  source_ref TEXT NOT NULL CHECK (length(trim(source_ref)) > 0)
);

-- ---------------------------------------------------------------------
-- 5. Immutable audit log + internal rate limiting
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS outreach_audit_log (
  audit_id     TEXT PRIMARY KEY,
  occurred_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  actor        TEXT NOT NULL,
  action       TEXT NOT NULL,
  subject_type TEXT,
  subject_id   TEXT,
  outcome      TEXT NOT NULL CHECK (outcome IN ('allowed','blocked','error','info')),
  reason_codes TEXT,          -- JSON array, no PII
  detail       TEXT,          -- JSON, redacted
  request_id   TEXT
);

CREATE INDEX IF NOT EXISTS ix_audit_occurred ON outreach_audit_log(occurred_at);
CREATE INDEX IF NOT EXISTS ix_audit_subject ON outreach_audit_log(subject_type, subject_id);

CREATE TRIGGER IF NOT EXISTS trg_audit_no_update
BEFORE UPDATE ON outreach_audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log_is_append_only'); END;

CREATE TRIGGER IF NOT EXISTS trg_audit_no_delete
BEFORE DELETE ON outreach_audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log_is_append_only'); END;

CREATE TABLE IF NOT EXISTS internal_rate_limit (
  bucket_key   TEXT PRIMARY KEY,
  window_start TEXT NOT NULL,
  hit_count    INTEGER NOT NULL DEFAULT 0
);
