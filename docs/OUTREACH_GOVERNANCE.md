# Outreach governance

The Worker mounts the internal API when `OUTREACH_GOVERNANCE_ENABLED` is `true`. Leave it disabled until the data dependencies, authentication and exclusive sending path have been verified. HTTPS requests work on both production hostnames without redirecting bearer credentials. Configure clients to use `https://www.muffindata.online`.

## API access

Each workflow gets a separate secret. The Worker derives identity from the matching bearer token. An optional `X-Workflow-Id` must match that identity. Shared credentials that match multiple workflows are rejected. Success responses and errors are marked `no-store`.

| Workflow | Worker secret name | Operations |
| --- | --- | --- |
| Email Desk | `INTERNAL_TOKEN_EMAIL_DESK` | Readiness, status, suppression screening and import, reservation and dispatch |
| Commercial Desk | `INTERNAL_TOKEN_COMMERCIAL_DESK` | Readiness, status and suppression screening |
| Executive Report | `INTERNAL_TOKEN_EXEC_REPORT` | Readiness, status and suppression screening |
| Reconciliation operator | `INTERNAL_TOKEN_OUTREACH_OPERATOR` | Expiry and evidence-backed reconciliation |

Read-only workflows can write rate-limit and audit telemetry. They cannot mutate the prospect, suppression or ledger tables. Readiness for a read-only workflow cannot authorize a send.

| Method and path | Request fields |
| --- | --- |
| `POST /internal/outreach/readiness-check` | `prospect_id` |
| `GET /internal/outreach/status` | No body |
| `POST /internal/suppressions/screen` | `email`, `domain` or both |
| `POST /internal/suppressions/import` | `records` with scope, target, reason and evidence reference |
| `POST /internal/outreach/reserve` | `prospect_id`, `idempotency_key` |
| `POST /internal/outreach/dispatch` | `outreach_id` |
| `POST /internal/outreach/outcome` | `outreach_id`, `state`, `provider_ref` for reconciliation |

The server supplies timestamps. Use one stable idempotency key per intended send. The authenticated Email Desk reserves and then dispatches with the returned outreach ID. Dispatch rechecks mutable evidence and atomically claims the reservation and reads the approved recipient and draft. The Worker calls the private service binding once. The operator reconciles confirmed acceptance using opaque provider evidence. Use `reconciled_not_sent` only for a reservation that never dispatched or a definitive rejection. An interrupted or ambiguous dispatch keeps the gate closed. If its evidence proves acceptance, reconcile it as sent. For ambiguous non-acceptance, leave sending disabled until an operator has documented the evidence and arranged a reviewed data repair. The suppression screen reports whether screening cleared. A lawful-basis assessment and full readiness are required independently.

## Sender and credential isolation

Use per-role OAuth principals on an approved private gateway. Hold the four independent Worker tokens in the gateway or operator secret store and expose only each principal's allowed operations. Verify that scheduled ChatGPT runs can use the scoped connection before enabling dispatch. Keep the operator credential out of every scheduled workflow.

The Worker requires both `OUTREACH_SENDING_ENABLED=true` and a private `OUTREACH_TRANSPORT` service binding. The adapter must have no public route and no other callers with that binding. It must hold the only Hostinger send credential for the commercial sender used by the automation. It accepts one approved recipient, subject, text and outreach ID and fixes the sender to the authorized mailbox. It returns a 2xx JSON result with `status: "accepted"` and an opaque `reference` only after confirmed provider acceptance. A definitive refusal returns `temporary_rejection` or `permanent_rejection` as its status. Treat other responses and lost connections as ambiguous, with reconciliation against provider evidence. Keep permanent recipient failures blocked and verify temporary delivery failures independently before release.

The production adapter and exclusive credential policy still need verification. Direct Hostinger SMTP, webmail, aliases and send-enabled connectors each need to be restricted for the automated sender. If the account cannot enforce that restriction while preserving legitimate correspondence, leave automated commercial sending off. For an emergency, remove the adapter's sending capability and set `OUTREACH_SENDING_ENABLED=false`. Revocation or disabling can stop future calls but cannot undo provider acceptance already in progress. Transactional website emails use the separate Resend configuration.

## Deployment and recovery

Run `npm run test:outreach`, `npm run test:workers`, `npm test`, the build and the release checks. The existing pipeline applies migrations to isolated development and staging databases and promotes the exact development artifact. Production CI keeps D1 Read and refuses deployment when migrations are pending. Backup and migration use a separately approved operator credential. Export to restricted storage outside the checkout, hash the export and restore it into a fresh isolated D1 target. Compare schema and row totals, including legacy submissions, CRM evidence and migration history. After verification apply 0005 and the separate transactional 0006 through the approved production migration procedure. The repository's migrations do not create `crm_lead_links`. Verify the schema and freshness of that evidence before enabling the routes. Import the approved private seed through the operator session with sending disabled and verify counts and hashes without printing the input.

Use the existing code-only rollback first when the Worker release is faulty. The separate SQL rollback drops governance tables and removes exactly the 0005 migration record. Preserve ledger, suppression and audit records and obtain explicit authorization before using it on any database with operational data. Submissions, other application tables and earlier history remain in place. Never commit a private seed, backup or CRM export.

The cold-outreach window ends December 25, 2026 IST. The current package blocks new sends during the follow-up-only window and after December 31. Follow-up authorization has no send path in this version.
