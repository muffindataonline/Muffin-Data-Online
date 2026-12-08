-- =====================================================================
-- Rollback for migration 0005_outreach_governance
--
-- IMPORTANT: this file lives in rollbacks/, NOT in migrations/.
-- `wrangler d1 migrations apply` applies every .sql file it finds in the
-- configured migrations directory, in filename order. A rollback file
-- sitting inside migrations/ would therefore be executed as a FORWARD
-- migration and would drop the governance tables it is meant to protect.
-- Keeping it in a sibling directory makes that impossible.
--
-- Run manually and only on purpose:
--   wrangler d1 execute muffin-data-db --remote \
--     --file=rollbacks/0005_outreach_governance_rollback.sql
--
-- Drops ONLY objects created by 0005. Existing production tables
-- (submissions, crm_lead_links, contact_messages, enquiries, quotes,
--  referrals, d1_migrations) are untouched.
-- =====================================================================

DROP TRIGGER IF EXISTS trg_outreach_outcome_gate;
DROP TRIGGER IF EXISTS trg_outreach_reservation_gate;
DROP TRIGGER IF EXISTS trg_audit_no_delete;
DROP TRIGGER IF EXISTS trg_audit_no_update;
DROP TRIGGER IF EXISTS trg_prospect_eligible_gate_update;
DROP TRIGGER IF EXISTS trg_prospect_eligible_gate_insert;
DROP TRIGGER IF EXISTS trg_suppression_temp_failure_requires_reverification;
DROP TRIGGER IF EXISTS trg_suppression_no_silent_release;

DROP TABLE IF EXISTS internal_rate_limit;
DROP TABLE IF EXISTS outreach_audit_log;
DROP TABLE IF EXISTS crm_duplicate_review;
DROP TABLE IF EXISTS crm_evidence_checkpoint;
DROP TABLE IF EXISTS outreach_send_gate;
DROP TABLE IF EXISTS outreach_ledger;
DROP TABLE IF EXISTS prospect_queue;
DROP TABLE IF EXISTS email_suppressions;

-- Remove the migration record so it can be re-applied cleanly.
DELETE FROM d1_migrations WHERE name = '0005_outreach_governance.sql';
