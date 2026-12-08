# Outreach governance

The Worker mounts the internal API when `OUTREACH_GOVERNANCE_ENABLED` is `true`. Leave it disabled until the data dependencies, authentication and exclusive sending path have been verified. HTTPS requests work on both production hostnames without redirecting bearer credentials. Configure clients to use `https://www.muffindata.online`.

## API access

Each workflow gets a separate secret. The Worker derives identity from the matching bearer token. An optional `X-Workflow-Id` must match that identity. Shared credentials that match multiple workflows are rejected. Success responses and errors are marked `no-store`.

| Workflow | Worker secret name | Operations |
| --- | --- | --- |
| Email Desk | `INTERNAL_TOKEN_EMAIL_DESK` | Readiness, status, suppression screening and import, reservation and outcome |
| Commercial Desk | `INTERNAL_TOKEN_COMMERCIAL_DESK` | Readiness, status and suppression screening |
| Executive Report | `INTERNAL_TOKEN_EXEC_REPORT` | Readiness, status and suppression screening |

Read-only workflows can write rate-limit and audit telemetry. They cannot mutate the prospect, suppression or ledger tables. Readiness for a read-only workflow cannot authorize a send.

| Method and path | Request fields |
| --- | --- |
| `POST /internal/outreach/readiness-check` | `prospect_id` |
| `GET /internal/outreach/status` | No body |
| `POST /internal/suppressions/screen` | `email`, `domain` or both |
| `POST /internal/suppressions/import` | `records` with scope, target, reason and evidence reference |
| `POST /internal/outreach/reserve` | `prospect_id`, `idempotency_key` |
| `POST /internal/outreach/outcome` | `outreach_id`, `state`, `provider_ref` for reconciliation, optional `error_detail` |

The server supplies timestamps. Use a stable idempotency key of at least eight characters per intended send. Reserve once, then use the returned outreach ID to transition to `sending` immediately before dispatch. This transition is single-use and rechecks current evidence, including suppression and expiry. On provider acceptance record `accepted`, then reconcile with provider evidence. `sending`, `accepted`, `ambiguous`, `failed` and `expired` can hold the gate until reconciled. Use `reconciled_not_sent` only with evidence no send took place. If delivery is unknown, recovery starts with provider reconciliation. Use opaque references for evidence and avoid storing raw provider logs in the ledger.

## Sender and credential isolation

Put OAuth authentication on a private broker or per-role MCP connection, with the three Worker tokens held in a secret store. Use the available connector authentication surface to keep authorization outside prompts and tool arguments. Restrict the broker's audiences and tools by role. The broker must be the sole holder of the outreach mail credential and the only route to the provider for that sender identity. It must consume the send authorization itself and persist a provider reference or reconcile an uncertain result. Direct Hostinger SMTP, webmail, aliases and send-enabled connectors can bypass this Worker unless their write access for the outreach sender is removed or restricted. No provider is wired by this change.

## Deployment and recovery

Run `npm run test:outreach`, `npm test`, the build and the release checks. The existing pipeline applies migrations to isolated development and staging databases and promotes the exact development artifact. Production CI keeps D1 Read and refuses deployment when migrations are pending. Production backup and migration require a separate approved D1 Write session. Verify the backup by hash and scratch restore, confirm migration history and the CRM evidence source in each environment, then apply 0005 through the approved migration procedure. The repository's migration history does not create `crm_lead_links`. Missing CRM data fails readiness closed. Verify a trustworthy nonproduction fixture and the live schema before enabling the routes.

Use the existing code-only rollback first when the Worker release is faulty. The separate SQL rollback drops governance tables and removes exactly the 0005 migration record. Preserve ledger, suppression and audit records and obtain explicit authorization before using it on any database with operational data. Submissions, other application tables and earlier history remain in place. Never commit a private seed, backup or CRM export.

The cold-outreach window ends December 25, 2026 IST. The current package blocks new sends during the follow-up-only window and after December 31. Follow-up authorization has no send path in this version.
