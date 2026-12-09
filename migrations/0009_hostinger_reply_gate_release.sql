-- Release only the current reply's slot after a definitive not-sent outcome.
-- Ambiguous sends and confirmed sends keep the existing gate behavior.
CREATE TRIGGER IF NOT EXISTS hostinger_reply_clear_send_gate
AFTER UPDATE OF state ON hostinger_thread_replies
WHEN NEW.state = 'reconciled_not_sent' AND (
  OLD.state IN ('failed', 'expired')
  OR (OLD.state = 'reserved' AND julianday(OLD.expires_at) <= julianday(NEW.updated_at))
)
BEGIN
  UPDATE outreach_send_gate
     SET last_send_at = NULL, last_outreach_id = NULL, updated_at = NEW.updated_at
   WHERE gate_id = 1 AND last_outreach_id = NEW.reply_id;
END;
