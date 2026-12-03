# Database migration proposal — NOT APPLIED

> **Status:** proposal only. No migration was written to `migrations/`, nothing was run against D1 (local or production), and no production data was read or changed. Apply only after written founder approval.

## Key finding: most new form fields need no schema change

The `submissions` table stores every validated submission in full in `payload` (JSON). New fields in `PROPOSED_SUPPLIER_FORM_FIELDS.csv` and `PROPOSED_BUYER_FORM_FIELDS.csv` can be added by changing only:

1. `shared/schemas.js` (validation, shared by the browser and the Worker)
2. `shared/options.js` (option lists)
3. the form components
4. `worker/email.js` (the email to the team)

New fields are then stored in `payload` automatically. Old rows stay valid.

## Optional schema changes (for reporting and retention only)

The proposed file is `migrations/0005_submission_reporting.sql`. **It has not been created.**

```sql
-- Additive only: no renames, no drops, no data rewrites.
ALTER TABLE submissions ADD COLUMN dataset_category TEXT;   -- filled for new rows only
ALTER TABLE submissions ADD COLUMN consent_version TEXT;    -- version of privacy notice shown
ALTER TABLE submissions ADD COLUMN payload_hash TEXT;       -- duplicate detection
ALTER TABLE submissions ADD COLUMN purge_after TEXT;        -- retention date (ISO)
CREATE INDEX IF NOT EXISTS idx_submissions_dupe ON submissions (kind, email, payload_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_purge ON submissions (purge_after);
```

**Worker changes that would go with it:**

- **Duplicate guard:** reject an identical `(kind, email, payload_hash)` within 10 minutes, returning the original reference instead of creating a new row and emails.
- **Retention job:** a Cron Trigger (e.g. daily) that deletes or anonymises rows past `purge_after` in `submissions` and in the legacy tables. The retention period must first be confirmed by the founder and counsel (Q11).
- Record `consent_version` from a constant that changes whenever the privacy notice changes.

## Proposed rollout (after approval)

1. **Back up production first:** `npx wrangler d1 export muffin-data-db --remote --output=backup-YYYYMMDD.sql`
2. **Test locally:**
   - add the migration file
   - run `npm run db:migrate:local`
   - run `npx wrangler dev`
   - submit every form
   - check that rows, emails and validation work
3. **Deploy the Worker code** that tolerates both old and new schemas (it doesn't depend on the new columns).
4. **Apply to production:** `npm run db:migrate:remote`
5. **Smoke-test** each form in production, then check that the new columns are populated for new rows.
6. **Rollback:** the added columns are unused by old code and can stay. If needed, restore from the export.

## Field-level changes that are behaviour changes (founder decision)

- Make `phone` and `designation` optional on the Sell form (data minimisation).
- Remove `documentationLinks`, or add the hint "public documentation only".
- Add the new buyer fields: intended use, preferred format, coverage period, geographic coverage, optional budget band, compliance requirements.
- Add the new supplier fields: geographic coverage, dataset title, optional restriction note.
- Use shorter limits and explicit "no personal data / credentials / confidential records" hints on all free-text fields.
