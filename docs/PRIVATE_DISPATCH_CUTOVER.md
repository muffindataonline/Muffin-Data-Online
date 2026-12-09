# Private dispatch cutover — release specification

Status: implemented with dispatch disabled and no cron configured. Live activation still requires the evidence below. Chat-based monitoring and drafting must never reserve or send. The public workflow gateway exposes status, readiness and suppression screening only.

## Implementation contract
Use a private scheduled Worker with no public routes or previews. Prefer reusing existing governance functions through a private service binding rather than duplicating eligibility logic. The scheduler must not possess provider credentials; only the private transport may hold them. Keep all enable flags false and omit the cron trigger until release validation. Do not require public Access enrollment for private service-to-service calls; separately secure any operator or monitoring interface. Never substitute unauthenticated public endpoints.

Use existing reserveSend, reserveThreadReply and dispatchThreadReply controls after inspecting their full contracts. Do not create a second ledger or hourly gate. Pin approved content, verify CRM snapshot freshness, consent, lawful basis, suppression, duplicate and latest Sent/thread evidence. Prioritize eligible inbound replies; at most one eligible dispatch per rolling hour across both reply and cold paths. Preserve campaign deadlines. Ambiguous results require reconciliation, not retry.

## Release acceptance tests
- Disabled scheduler cannot reserve or send; no public route can invoke dispatch.
- Monitoring identities cannot reserve or send; enforce connector permission isolation, not just prompt instructions.
- Missing or stale CRM evidence, consent, suppression checks or draft approval blocks dispatch.
- Concurrent scheduled invocations and cold/reply contention permit at most one dispatch per rolling hour.
- Provider timeout or ambiguous response holds the gate until authoritative reconciliation.
- Production transport secrets are present only where required; no secret values in logs or repository.
- Development and staging use synthetic providers and cannot send real mail.
- Verify free-tier limits, backup/restore, rollback and emergency disable.
- Controlled internal recipient test after prerequisites: provider acceptance, Sent record, threading and received authentication headers.
- Enable commercial sending only after documented passing evidence. No paid resources.

## Components and credentials

| Component | Configuration |
| --- | --- |
| `muffin-data-outreach-scheduler` | `wrangler.outreach-scheduler.jsonc`, no routes, previews, cron, D1 or provider credentials. Only the named `GOVERNANCE_DISPATCH` service binding and a `PRIVATE_DISPATCH_KEY` secret. |
| `muffin-data` | `worker/production.js` exposes the normal website and the named `PrivateDispatch` RPC entrypoint. Provision the same `PRIVATE_DISPATCH_KEY` as a secret. Keep it separate from `OUTREACH_TRANSPORT_KEY` and all operator and workflow credentials. |
| `muffin-data-outreach-transport` | Keep `HOSTINGER_AGENTIC_MAIL_API_TOKEN`, `HOSTINGER_MAILBOX_RESOURCE_ID` and `OUTREACH_TRANSPORT_KEY` in private Worker secrets. Only `muffin-data` holds the matching transport key. No scheduler, ChatGPT workflow or CRM access path gets a provider credential. |

Generate `PRIVATE_DISPATCH_KEY` as 32 random bytes encoded as 64 lower-case hex characters. Set it in each Worker's **Settings → Variables and Secrets → Add → Secret** in Cloudflare. Enter credentials directly in the secure form. Cloudflare service binding access plus the shared secret authenticate the private call without a Zero Trust enrollment or public Access token. Existing public operator endpoints still require their dedicated bearer and canonical HTTPS hostname. A private binding cannot disable the independent Hostinger connector. Verify the effective Hostinger action policy of the owning ChatGPT workspace before production tests. A monitoring prompt or an approval prompt alone is insufficient.

## Operator intake and recovery

- Thread approval uses the existing operator-only `/internal/mail/reply/content` and `/internal/mail/reply/approve`. Review the source message, current Sent evidence, exact HubSpot link, CRM snapshot, suppression, documented consent and lawful basis before approving the exact draft. Unresolved replies stay ahead of cold outreach.
- Cold approval uses `POST /internal/outreach/draft/approve` with the operator bearer, `prospect_id`, `recipient`, `subject` and `text`. The request pins the exact verified draft and authorization timestamps in migration `0010_private_dispatch_approvals.sql`. It creates no reservation. Changing pinned content blocks both reservation and the atomic send claim. Existing qualification, evidence freshness, suppression, campaign and duplicate rules still apply at dispatch.
- Review reservations and provider outcomes using existing operator reconciliation and Sent evidence endpoints. A lost response or failed outcome write can leave an ambiguous or sending state. Preserve the hold and reconcile against authoritative provider evidence before any further send.
- Rehearse the additive `0010` migration against a protected isolated copy at `0009`. Compare preexisting table counts, migration history, canonical objects, and the audit digest. Verify foreign keys with the supported D1 check. If managed D1 denies `PRAGMA integrity_check`, retain that diagnostic and run the full integrity check on the protected isolated SQLite restore. A foreign-key check alone does not establish physical integrity.

## Release and rollback

1. Run `npx --no-install wrangler deploy --dry-run --config wrangler.outreach-scheduler.jsonc` and the app bundle dry run. Verify the scheduler has no public route, preview URL, cron or provider binding.
   For staging, use `--env staging` with that scheduler configuration. Its only binding targets the named entrypoint on `muffin-data-staging`. Staging exports the entrypoint while the `APP_ENV` check blocks execution even if enable flags are set by mistake. Keep any mock transport in the isolated test fixture. The deployed staging configurations carry no transport binding or provider credential.
2. After tests, deployment permission and staging gates pass, deploy the site entrypoint disabled before deploying the disabled scheduler. Keep `PRIVATE_DISPATCH_ENABLED=false` on both, `PRIVATE_DISPATCH_MODE=disabled` on the site, and omit the active production cron. Verify both deployed versions and the named binding. Use the existing reviewed promotion path for the website.
3. After credential confinement, D1 and operator evidence are verified, use a reviewed one-shot invocation of the existing private binding for the synthetic internal recipient. Set site mode to `internal_test` and securely set `PRIVATE_DISPATCH_TEST_RECIPIENT` to the approved address. This restricts both paths to that recipient and retains the shared rolling-hour gate. For a threading test, approve one internal reply first. Verify acceptance, Sent and received headers. Restore disabled settings after the test. Production cron stays absent throughout this rehearsal.
4. Resume commercial activation only after internal evidence, connector confinement, staging and rollback gates pass. Commercial mode and an active cron are separate deliberate release changes. Preserve the existing campaign calendar.
5. To stop, disable the scheduler and remove its cron, set `PRIVATE_DISPATCH_ENABLED=false` and `PRIVATE_DISPATCH_MODE=disabled` on `muffin-data`, and disable `OUTREACH_SENDING_ENABLED` and `OUTREACH_ADAPTER_ENABLED`. Verify those live flags before rolling back the site or adapter to a prior version. Previous site versions may contain the old workflow dispatch routes. Keep `0010`, the shared gate and all historical records. Reconcile any in-flight or ambiguous send before reopening.
