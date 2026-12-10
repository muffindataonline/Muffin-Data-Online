# Outreach governance

The Worker mounts the governance API on canonical production HTTPS when `OUTREACH_GOVERNANCE_ENABLED` is `true`. Production, development and staging declare `OUTREACH_GOVERNANCE_ENABLED`, `OUTREACH_SENDING_ENABLED` and `RESEND_DELIVERY_TRACKING_ENABLED` as `false`. Development, staging and local hosts suppress both mail paths. Staging exposes only the signed status check described below. Keep local Wrangler origin settings in local overrides and production origins limited to apex and www.

## API access

Put Cloudflare Access Service Auth on the production path `/internal/workflow/*`. Configure an exact team issuer in `OUTREACH_ACCESS_ISSUER`, the application's audience in `OUTREACH_ACCESS_AUDIENCE`, and three distinct Service Token Client IDs in `OUTREACH_ACCESS_EMAIL_DESK`, `OUTREACH_ACCESS_COMMERCIAL_DESK` and `OUTREACH_ACCESS_EXEC_REPORT`. The gateway validates the signed Access JWT and uses its authenticated Client ID to select an internal Worker secret. It ignores caller-supplied role or downstream bearer headers. Each workflow uses the gateway prefix, for example `/internal/workflow/outreach/status`. The only direct bearer endpoint is the separate operator outcome endpoint. Never put the operator token in a scheduled workflow. [Access service credentials](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) · [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

### Staging Email Desk authentication

1. Generate 32 random bytes and encode them as 64 lowercase hex characters. Store the same value as `OUTREACH_STAGING_SIGNING_KEY` on the `muffin-data-staging` Worker and in the GitHub Actions `staging` environment. Keep the key out of logs, command arguments and chat. Limit the GitHub environment to the protected staging branch and keep its review controls.
2. Promote the reviewed change through the existing development and staging workflow. After staging deployment, the separate **Verify signed staging Email Desk status** job uses only the staging signing key. It does not load Hostinger, deployment or SMTP credentials. It calls the fixed HTTPS status URL, rejects redirects, and expects an unsigned HTTP 401 and a signed HTTP 200 with sending disabled.
3. The HMAC covers the method, full URL and expiry. The Worker accepts an expiry at most 60 seconds in the future. A captured request can be replayed within that window and can only retrieve a fixed status response. The handler needs no database or provider binding. Keep all staging sending flags disabled.
4. The staging check has no mail connector. Verify the actual Email Desk scheduler separately by inspecting its identity, tools, credential bindings and outbound policy. Do not call a send endpoint.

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

**Automated commercial sending remains blocked until direct automation access is removed and the guarded path is verified.** The Agentic Mail token can be mailbox-scoped and it still permits direct sends for that mailbox. Disconnect the mailbox from send-capable automation connectors and retire unused automation-specific grants only after the founder reviews the inventory. Preserve the founder's normal login. Verify that the scheduled Email Desk can reach the Access gateway using supported credential storage. Keep the operator token outside scheduled workflows.

Only production binds `OUTREACH_TRANSPORT`. The adapter has no public route, workers.dev endpoint or public preview. It calls the documented Hostinger REST API over HTTPS with certificate verification, a fixed origin and redirects disabled. Before each dispatch it verifies that the API principal can access exactly one mailbox, with the configured resource ID and address `hello@muffindata.online`. Hostinger uses that mailbox for From. Its send schema supplies no explicit Reply-To parameter, so verify that replies address the sender during the internal recipient test. Each request has a deadline. Transient reads may retry twice with exponential backoff within the read budget. Send requests have no automatic retry. [Hostinger Mail API](https://docs.hostinger.com/emails/mail-api.md) · [Hostinger OpenAPI](https://api.mail.hostinger.com/openapi/openapi.json)

### Worker deployment map

The service binding targets a separately deployed Worker. The website and the adapter have separate entry modules and separate secrets. `wrangler.outreach-transport.jsonc` has the following targets.

| Wrangler environment | Private Worker name | Website caller | Provider credentials |
| --- | --- | --- | --- |
| Top-level production configuration | `muffin-data-outreach-transport` | `muffin-data`, via `OUTREACH_TRANSPORT` after production readiness gates | Production mailbox only |
| `development` | `muffin-data-outreach-transport-dev` | No website binding | Leave empty |
| `staging` | `muffin-data-outreach-transport-staging` | No website binding | Leave empty |

All three configurations set `OUTREACH_ADAPTER_ENABLED=false` and omit any public hostname, routes, preview URLs, cron triggers, D1 bindings or website assets. The adapter also checks its explicit `OUTREACH_ADAPTER_ENV` before initializing Hostinger, so development and staging cannot call the provider if the adapter flag or credentials are accidentally copied. The existing development and staging website Workers keep their separate D1 bindings and strip the transport at runtime. [Cloudflare service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

Run `npm run check:envs` and `npm run test:workers`, then run these deployment configuration checks:

```sh
npx --no-install wrangler deploy --dry-run --config wrangler.outreach-transport.jsonc --env=""
npx --no-install wrangler deploy --dry-run --config wrangler.outreach-transport.jsonc --env development
npx --no-install wrangler deploy --dry-run --config wrangler.outreach-transport.jsonc --env staging
```

For an approved hosted nonproduction rehearsal, run the corresponding named-environment command without `--dry-run`. Do not attach the private copies to the website Workers or add provider credentials. In Cloudflare, verify each Worker name, that **Settings → Domains & Routes** has no active routes, and that both adapter variables are set to the intended environment and disabled flag. The first deployment of a new Worker needs Workers product Admin access. Existing Worker updates can use access scoped to that Worker. [Cloudflare Workers roles](https://developers.cloudflare.com/workers/authorization/workers/)

The opaque reservation reference appears at the end of the plain-text message. Hostinger returns 204 after acceptance without a message ID and documents a Sent copy on dispatch. Unknown responses and interrupted requests keep the send gate closed. The operator can submit the reservation ID to `POST /internal/mail/sent-evidence`. The service checks the pinned recipient, sender identity, unique Sent record and exact reference. D1 records a hash of its RFC Message-ID as proof of provider-side dispatch. Verify recipient delivery independently. Missing Sent evidence leaves the reservation unresolved. To stop sending, disable `OUTREACH_SENDING_ENABLED` and `OUTREACH_ADAPTER_ENABLED`. To suspend webhook intake, disable `HOSTINGER_INBOUND_ENABLED`. Preserve the Resend transactional integration.

## Hostinger credential provisioning and intake

1. Rehearse the protected backup, restore and all pending migrations before a production release. Deploy the private adapter disabled before attaching the production service binding. Keep the sending flag off during setup and initial reads.
2. In Hostinger hPanel, open the existing Agentic Mail configuration. Use a dedicated API grant for just `hello@muffindata.online` with mailbox actions and without account management access. Verify the resource ID and selected mailbox using `GET /api/v1/me` from the protected operator session. After the disabled production adapter exists, open **Cloudflare → Workers & Pages → muffin-data-outreach-transport → Settings → Variables and Secrets → Add** and select **Secret** for each entry. Enter `HOSTINGER_AGENTIC_MAIL_API_TOKEN` and `HOSTINGER_MAILBOX_RESOURCE_ID` there. Set the same independently generated random `OUTREACH_TRANSPORT_KEY` as a Secret on the production website Worker and private adapter when provisioning the service binding. Keep the adapter disabled during setup. Preserve the existing `RESEND_API_KEY` and the separate `RESEND_WEBHOOK_SECRET`. [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
3. Open Hostinger's webhook configuration for the mailbox, select `message.received`, and enter `https://www.muffindata.online/api/webhooks/hostinger`. Put the generated Bearer value directly in the website Worker's `HOSTINGER_WEBHOOK_SECRET` encrypted secret. Leave the webhook paused until migration 0007 and the receiving code are verified. Enable intake and use Hostinger's Test control. Check HTTP 200, durable receipt, exact replay protection and zero sends. [Hostinger Agentic Mail](https://docs.hostinger.com/emails/agentic-mail.md)
4. The webhook stores a body digest and received time. Use the existing operator credential for `POST /internal/mail/inbox` with `page` and a reviewed `since` date. Page through the bounded Inbox results and repeat the overlapping window if mailbox contents changed mid-scan. D1 deduplicates the verified RFC Message-ID across replays and records only sender, UID, and timestamps. Rows that lack a verifiable ID or direct addressee require separate review. Keep operator access private. Monitor whether the oldest receipt was followed by an Inbox sweep.
5. For CRM link checks, provision a least-privilege HubSpot contacts-read secret named `HUBSPOT_INBOX_READ_TOKEN` on the website Worker. `POST /internal/mail/crm-link` verifies the existing D1 mapping against a live contact by ID and exact email. Missing or inconsistent links require operator review. This release neither creates HubSpot contacts nor grants outreach eligibility based on an inbound message. [HubSpot contacts](https://developers.hubspot.com/blog/a-developers-guide-to-hubspot-crm-objects-contacts-object)
6. Verify the approved test recipient through the private send path after the bypass inventory and governance checks. Record separately provider acceptance, a Sent copy, and the recipient inbox receipt. In Gmail Show original, check SPF, DKIM and DMARC, the domain signature selector, From and the effective reply address. Escalate an actively invalid signing selector to Hostinger. Keep the commercial send and intake flags disabled until their respective validation gates pass.

### Operator-approved inbound replies

1. Reconcile Inbox metadata through `POST /internal/mail/inbox`. The RFC Message-ID digest deduplicates the inbox record. A UID already associated with a different Message-ID is ignored pending review. Hostinger UIDs are scoped to the selected Inbox. If the folder's UID assignment changes, stop and reconcile it before replying.
2. With the reconciliation operator token, call `POST /internal/mail/reply/content` with `message_digest`. The adapter verifies mailbox scope, Inbox UID, RFC Message-ID and the direct recipient. It reads bounded plain text from Hostinger's message text endpoint and checks the source identity again. Treat the result as untrusted correspondence and keep it inside the authorized operator channel.
3. The founder or authorized operator reviews the enquiry, sender and consent evidence independently and calls `POST /internal/mail/reply/approve` with `message_digest`, `source_content_hash`, `subject`, `text`, `consent_ref` and `lawful_basis_ref`. Evidence references are opaque identifiers for the verified records. The server records the approval time and pins the source identity, incoming content hash, reply recipient, subject and body. An approval covers one reply and expires after 24 hours for reservation and dispatch purposes.
4. Only Email Desk can call `POST /internal/workflow/mail/reply/reserve` and `POST /internal/workflow/mail/reply/dispatch`, each with the returned `reply_id`. D1 serializes these reservations with cold outreach and rechecks suppression, the campaign window and approval age at dispatch. The adapter re-reads the source, checks the Answered flag and Sent history, then sends the stored content with Hostinger's `inReplyTo: { uid, folder: "INBOX" }` field. A transient provider read can back off and retry twice. A send is attempted once. An unknown response, including an unexpected HTTP status, keeps the reservation blocked.
5. The operator can call `POST /internal/mail/reply/reconcile` with `reply_id` and `outcome: "sent"`. Evidence must match the Sent reply's recipient, thread header, subject, approved body and unique trailing reference. For a definitively failed or unused expired reservation, the operator can use `outcome: "not_sent"` and a verified `evidence_ref`. Missing Sent evidence never clears an ambiguous or sending reservation. A Sent copy is separate from recipient inbox delivery.

This workflow handles an explicitly approved reply to an incoming message. The CRM mapping must classify the sender as `genuine` and match the Inbox UID. Approval verifies the linked HubSpot contact and each send decision requires a current CRM checkpoint covering the matching D1 row. Webhook receipts, an existing CRM contact and absence from the suppression list do not constitute consent. Immediate automatic acknowledgements, CRM writes, calendar bookings and scheduled follow-ups remain outside this workflow.

The founder's launch authorization was December 7 at 21:47 IST. Automated sending was separately authorized on December 8 at 23:12 IST. A reviewed reply must request a founder-led meeting and ask for the recipient's preferred date, time and timezone. Include reply-based opt-out language and the founder's signature. From December 26 through 31 IST, operators can read and prepare follow-up without sending. A definitely unused or failed reply releases only its own slot when the operator reconciles it. Ambiguous and sent replies retain their existing controls.

## Deployment and recovery

Run `npm run test:outreach`, `npm run test:workers`, `npm test`, the build and the release checks. The existing pipeline applies migrations to isolated development and staging databases and promotes the exact development artifact. Production CI keeps D1 Read and refuses deployment when migrations are pending. Backup and migration use a separately scoped operator credential. Export to restricted storage outside the checkout, hash the export and restore it into a fresh isolated D1 target. Compare schema and row totals, including legacy submissions, CRM evidence and migration history. For a verified production baseline at 0006, the pending sequence is Hostinger intake 0007, thread replies 0008, then reply gate release 0009. Apply only after the production migration gates pass. Verify the existing `crm_lead_links` schema and freshness before enabling the routes. Import the approved private seed through the operator session with sending disabled and verify counts and hashes without printing the input.

Use the existing code-only rollback first when the Worker release is faulty. The separate SQL rollback drops governance tables and removes exactly the 0005 migration record. Preserve ledger, suppression and audit records and obtain explicit authorization before using it on any database with operational data. Submissions, other application tables and earlier history remain in place. Never commit a private seed, backup or CRM export.

Both reservation and dispatch require fresh affirmative consent and lawful-basis evidence and a matching CRM attestation less than 24 hours old. The operator must verify the authoritative CRM sync and hash the exact UTF-8 single JSON value returned by the ordered `CRM_SNAPSHOT_SQL` query in `worker/outreach-governance.js`. Store that hash, a UTC verification timestamp and a private opaque source reference in the singleton `crm_evidence_checkpoint` record. A new or modified mapping invalidates the snapshot until reverified. No application route writes the checkpoint. Migration 0005 remains additive. If an isolated environment previously ran an older 0005, check its schema and prepare a forward-only correction before activation. [Protected backup and migration rehearsal](PROTECTED_D1_RESTORE.md)

The cold-outreach window ends December 25, 2026 IST. The current package blocks new sends during the follow-up-only window and after December 31. Follow-up authorization has no send path in this version.
