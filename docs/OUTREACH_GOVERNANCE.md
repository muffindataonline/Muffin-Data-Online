# Outreach governance

The Worker mounts the internal API only on canonical production HTTPS when `OUTREACH_GOVERNANCE_ENABLED` is `true`. Production, development and staging declare all three toggles as `false`: `OUTREACH_GOVERNANCE_ENABLED`, `OUTREACH_SENDING_ENABLED` and `RESEND_DELIVERY_TRACKING_ENABLED`. Development, staging and local hosts suppress both mail paths and reject the internal endpoint even if production flags or credentials are present. Keep local Wrangler origin settings in local overrides and production origins limited to apex and www.

## API access

Put Cloudflare Access Service Auth on the production path `/internal/workflow/*`. Configure an exact team issuer in `OUTREACH_ACCESS_ISSUER`, the application's audience in `OUTREACH_ACCESS_AUDIENCE`, and three distinct Service Token Client IDs in `OUTREACH_ACCESS_EMAIL_DESK`, `OUTREACH_ACCESS_COMMERCIAL_DESK` and `OUTREACH_ACCESS_EXEC_REPORT`. The gateway validates the signed Access JWT and uses its authenticated Client ID to select an internal Worker secret. It ignores caller-supplied role or downstream bearer headers. Each workflow uses the gateway prefix, for example `/internal/workflow/outreach/status`. The only direct bearer endpoint is the separate operator outcome endpoint. Never put the operator token in a scheduled workflow. [Access service credentials](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) · [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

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

**Automated commercial sending remains blocked.** Hostinger app passwords and the existing send-capable connector grant mailbox access outside the Worker. Hostinger offers no verified read-only or adapter-only mailbox credential. Under separate approval, disconnect the commercial mailbox from the automation connector and revoke only the app passwords and grants used by automation. Retain the founder's normal mailbox login. Inventory SMTP clients, connected apps and agent tools and verify that only the adapter can send as automation. If the connector or another workflow retains direct sending access, leave the sending and adapter flags off. Also verify that the scheduled tool can authenticate to the Access gateway without exposing service credentials to prompts. The gateway is implemented, but this workspace's schedule integration is not established.

Only production binds `OUTREACH_TRANSPORT`. The dedicated adapter config has no public route, workers.dev endpoint or version URL. Deploy it separately, disabled, before a later approved production release attaches the binding. Provision `OUTREACH_TRANSPORT_KEY` as an encrypted secret on both Workers and `HOSTINGER_SMTP_APP_PASSWORD` on the adapter only. Keep `RESEND_API_KEY` in the website's existing secret and `RESEND_WEBHOOK_SECRET` as a separate secret. The adapter uses the native Workers socket API for certificate-verified implicit TLS to Hostinger on port 465. The SMTP envelope and From header fix `hello@muffindata.online` as sender. It accepts one recipient from the approved record and never retries a dispatch. The deadline covers connection, replies and writes.

The opaque reconciliation reference is the reservation ID and appears in the deterministic outbound Message-ID. Positive SMTP acceptance is a 250 after DATA and establishes server acceptance only. SMTP does not promise a copy in Sent. Reconcile using provider delivery evidence, any authenticated bounce or independent receipt, and the Message-ID. A lost response during DATA is ambiguous and keeps the gate closed. Confirmed permanent recipient or DATA rejection blocks future dispatch to that prospect. An emergency stop disables `OUTREACH_SENDING_ENABLED` and `OUTREACH_ADAPTER_ENABLED` and may revoke the adapter app password. Preserve the separate Resend transactional secret.

## Deployment and recovery

Run `npm run test:outreach`, `npm run test:workers`, `npm test`, the build and the release checks. The existing pipeline applies migrations to isolated development and staging databases and promotes the exact development artifact. Production CI keeps D1 Read and refuses deployment when migrations are pending. Backup and migration use a separately approved operator credential. Export to restricted storage outside the checkout, hash the export and restore it into a fresh isolated D1 target. Compare schema and row totals, including legacy submissions, CRM evidence and migration history. After verification apply 0005 and the separate transactional 0006 through the approved production migration procedure. The repository's migrations do not create `crm_lead_links`. Verify the schema and freshness of that evidence before enabling the routes. Import the approved private seed through the operator session with sending disabled and verify counts and hashes without printing the input.

Use the existing code-only rollback first when the Worker release is faulty. The separate SQL rollback drops governance tables and removes exactly the 0005 migration record. Preserve ledger, suppression and audit records and obtain explicit authorization before using it on any database with operational data. Submissions, other application tables and earlier history remain in place. Never commit a private seed, backup or CRM export.

Both reservation and dispatch require fresh affirmative consent and lawful-basis evidence and a matching CRM attestation less than 24 hours old. The operator must verify the authoritative CRM sync and hash the exact UTF-8 single JSON value returned by the ordered `CRM_SNAPSHOT_SQL` query in `worker/outreach-governance.js`. Store that hash, a UTC verification timestamp and a private opaque source reference in the singleton `crm_evidence_checkpoint` record. A new or modified mapping invalidates the snapshot until reverified. No application route writes the checkpoint. Migration 0005 remains additive. If an isolated environment previously ran an older 0005, check its schema and prepare a forward-only correction before activation. [Protected backup and two-migration rehearsal](PROTECTED_D1_RESTORE.md)

The cold-outreach window ends December 25, 2026 IST. The current package blocks new sends during the follow-up-only window and after December 31. Follow-up authorization has no send path in this version.
