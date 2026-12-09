-- Standalone repair for a recorded 0006 with its provider index missing.
-- Execute only after comparing the schema and passing the recovery gates.
CREATE INDEX IF NOT EXISTS idx_transactional_email_events_provider
ON transactional_email_events(provider_id, occurred_at);
