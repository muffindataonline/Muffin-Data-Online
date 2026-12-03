# Form and database final audit

Full field tables are in `FORM_AND_DATABASE_AUDIT.md`. Proposals are in `PROPOSED_SUPPLIER_FORM_FIELDS.csv`, `PROPOSED_BUYER_FORM_FIELDS.csv` and `DATABASE_MIGRATION_PROPOSAL.md`.

## Answers to the brief

| Question | Finding (from code) |
|---|---|
| Which fields exist and which are mandatory? | **Supplier:** "Sell your data" has 3 steps and about 30 fields, 24 of them required, covering company, dataset, ownership, licensing and exclusivity. "Data evaluation" has 16 fields, 12 required. **Buyer:** "AI developer" has 13 fields, 9 required. Field-by-field tables are in the audit. |
| Where is data stored? | Cloudflare D1 `muffin-data-db`, table `submissions`: key columns plus the full submission as JSON in `payload`. |
| Does validation work? | Yes. The same Zod schema runs in the browser and in the Worker. Unit tests pass, and a browser test showed client validation flagging 8 empty required fields on the buyer form. The server re-validates every submission. |
| Do submissions trigger notifications? | Yes, two emails through Resend: the full submission to `MAIL_TO`, and an acknowledgement to the submitter. A live send can only be checked on the deployed Worker with `RESEND_API_KEY` set. |
| Are duplicate submissions handled? | Partly. The button is disabled while sending, and there's a rate limit of 6 per hour per hashed IP. There's no content de-duplication; a guard is proposed. |
| Does sensitive form data reach analytics? | No. Only `form_type` and `page_path` are sent, and only after consent. Verified by unit tests and browser tests. |
| Production schema or data changed? | **No.** No migration was written or run, and no production query was made. |

## Gaps

- No automated retention (the policy says 24 months).
- Phone and designation are required on the Sell form.
- `documentationLinks` may point to confidential files.
- There's no admin screen for `status`.
- Full submissions are copied into email.
