-- =====================================================================
-- Muffin Data — initial data seed (REDACTED EXAMPLE)
--
-- This file is publishable. It contains NO real prospect records, NO real
-- email addresses and NO real suppression entries.
--
-- The real seed is PRIVATE operational data and must never be committed to
-- the public GitHub repository. Keep it outside version control, e.g.:
--
--     private/0001_initial_prospects.sql      (git-ignored)
--
-- Keep the real seed outside this repository and use the approved private runbook.
--
-- Everything here is deliberately inserted in a NON-ELIGIBLE state. Nothing
-- in this file asserts that a mailbox exists or that outreach is lawful.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Evidence-backed suppression: historical temporary delivery failure
--    Classified as TEMPORARY (not a permanent bounce), pending independent
--    reverification. Placeholder address only.
-- ---------------------------------------------------------------------
INSERT INTO email_suppressions
  (suppression_id, email_norm, domain_norm, suppression_key, scope, reason, source,
   evidence_ref, status, verified_at, verification_source, audit_ref)
VALUES
  ('sup_example_451', 'admin@example-suppressed.test', NULL, 'admin@example-suppressed.test',
   'email', 'temporary_delivery_failure', 'hostinger_bounce',
   'smtp-451-4.4.4', 'pending_reverification', NULL, NULL, 'seed:example')
ON CONFLICT(scope, suppression_key, reason) DO NOTHING;

-- ---------------------------------------------------------------------
-- 2. Research candidates — placeholders.
--    contact_verification_status = 'unverified'  -> cannot reach ELIGIBLE
--    suppression_status          = 'unchecked'   -> cannot reach ELIGIBLE
--    company/contact duplicate   = 'unchecked'   -> cannot reach ELIGIBLE
--    qualification_status        = 'RESEARCHED'  -> cannot reach ELIGIBLE
-- ---------------------------------------------------------------------
INSERT INTO prospect_queue
  (prospect_id, company_name, company_domain_norm, official_website,
   business_email, business_email_norm, country, jurisdiction,
   prospect_category, business_relevance, demand_evidence_type,
   contact_source_url, source_verified_at, contact_verification_status,
   company_duplicate_status, contact_duplicate_status, suppression_status,
   previous_outreach_status, lawful_outreach_basis, lawful_outreach_assessed_at,
   qualification_status, priority, founder_authorization_status,
   operational_readiness_status, audit_ref)
VALUES
  ('prs_example_01', 'Example Training Data Co', 'example-training.test', 'https://example-training.test',
   'sales@example-training.test', 'sales@example-training.test', 'United States', 'US',
   'ai_training_data_buyer', 'Placeholder candidate — replace with a verified record.',
   'inferred', NULL, NULL, 'unverified', 'unchecked', 'unchecked', 'unchecked',
   'unknown', NULL, NULL, 'RESEARCHED', 10, 'not_authorized', 'not_ready', 'seed:example'),

  ('prs_example_02', 'Example Data Supplier Ltd', 'example-supplier.test', 'https://example-supplier.test',
   'hello@example-supplier.test', 'hello@example-supplier.test', 'United States', 'US',
   'enterprise_data_supplier', 'Placeholder candidate — replace with a verified record.',
   'inferred', NULL, NULL, 'unverified', 'unchecked', 'unchecked', 'unchecked',
   'unknown', NULL, NULL, 'RESEARCHED', 20, 'not_authorized', 'not_ready', 'seed:example'),

  ('prs_example_03', 'Example AI Lab', 'example-ailab.test', 'https://example-ailab.test',
   'contact@example-ailab.test', 'contact@example-ailab.test', NULL, NULL,
   'ai_training_data_buyer', 'Placeholder candidate — replace with a verified record.',
   'inferred', NULL, NULL, 'unverified', 'unchecked', 'unchecked', 'unchecked',
   'unknown', NULL, NULL, 'RESEARCHED', 30, 'not_authorized', 'not_ready', 'seed:example'),

  ('prs_example_04', 'Example Partnerships Co', 'example-partner.test', 'https://example-partner.test',
   'partnerships@example-partner.test', 'partnerships@example-partner.test', NULL, NULL,
   'strategic_partnership_prospect', 'Placeholder candidate — replace with a verified record.',
   'inferred', NULL, NULL, 'unverified', 'unchecked', 'unchecked', 'unchecked',
   'unknown', NULL, NULL, 'RESEARCHED', 40, 'not_authorized', 'not_ready', 'seed:example'),

  ('prs_example_05', 'Example Evaluation Co', 'example-eval.test', 'https://example-eval.test',
   'contact@example-eval.test', 'contact@example-eval.test', NULL, NULL,
   'ai_evaluation_company', 'Placeholder candidate — replace with a verified record.',
   'inferred', NULL, NULL, 'unverified', 'unchecked', 'unchecked', 'unchecked',
   'unknown', NULL, NULL, 'RESEARCHED', 50, 'not_authorized', 'not_ready', 'seed:example')
ON CONFLICT(prospect_id) DO NOTHING;
