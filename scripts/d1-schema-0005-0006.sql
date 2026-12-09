SELECT type, name, tbl_name, sql
FROM sqlite_schema
WHERE tbl_name IN (
  'email_suppressions', 'prospect_queue', 'outreach_ledger', 'outreach_send_gate',
  'crm_duplicate_review', 'crm_evidence_checkpoint', 'outreach_audit_log',
  'internal_rate_limit', 'transactional_email_receipts', 'transactional_email_events'
)
ORDER BY tbl_name, type, name;
