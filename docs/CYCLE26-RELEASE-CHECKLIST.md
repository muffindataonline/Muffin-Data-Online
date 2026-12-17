# Protected staging review

## Evidence before integration

- Record head, base, tree, required jobs, actor and effective independent review for each candidate. Require a maintainer decision on #68. The stacked job on #70 is offline only. Integrate #70 into #69 only after separate authorization, then rerun the target checks and obtain fresh review on the combined head. Reconcile #68 and repeat the diff and approval checks on the final candidate. A push to develop starts deployment. Hold every merge until development is separately cleared.
- Inspect the actual account and class usage before authorization. Use only muffin-data-probe-nonces-development and muffin-data-probe-nonces-staging. Bind PROBE_NONCES to the matching external ProbeNonces SQLite class. Never share namespaces. No routes, previews, schedules, D1 or provider credentials on either coordinator.
- Verify application coverage and the founder policy. Keep machine service authorization limited to the exact verification paths, distinct service IDs and audiences per environment. Confirm path precedence and human access. Require a signed Access assertion and identity-bound muffin-probe-v2 proof on every machine request. Staging status also requires its existing HMAC. Test revocation, lost acknowledgement, two simultaneous claims, clock boundaries and strict denial on the wrong host. No raw headers in evidence.
- Compare object ID from the verified binding with protected EXPECTED_PROBE_OBJECT_ID and Worker NONPROD_PROBE_OBJECT_ID. A stable ID cannot detect same-namespace erasure. If continuity is uncertain, stop issuance and deny machine calls, preserve evidence, drain at least 60 seconds after last valid issuance, inspect storage and require independent authorization before resuming.

## Future authorized staging window

- Verify source commit and tree, upstream run, immutable artifact digest and individual bundle SHA-256 values. Do not substitute a local dry run for the protected artifact. Require independent deployment approval and an identified compatible recovery version before exposure.
- Confirm muffin-data-db-staging UUID ebf9714c-3ebc-4807-96fb-35c7fbf13ce7. Capture the current bookmark privately with wrangler d1 time-travel info muffin-data-db-staging --config wrangler.staging.jsonc. Confirm current retention and validate schema, ordered migrations, mail and consent triggers using reads only. Halt on drift. No automatic schema repair.
- Require disabled dispatch, adapters and monitoring, no cron, no alternate origins and no direct Worker preview URLs. Verify unauthorized denials, then authenticated GET /release.json and GET /api/health. Verify staging status rejects missing HMAC and allows valid dual authentication. Compare Worker version, release tree and DB binding after the operation. Do not submit a form or send a message.
- On mismatch stop traffic to probes under the approved incident plan. Preserve coordinator state and D1. Only a rehearsed probe-v4 version with the same environment, verified namespace, matching object ID and source tree qualifies. Otherwise hold and build a reviewed roll-forward with the existing guards. Recheck identity, denial and read-only checks. Database restoration is a separate decision.

## Mail and CRM verification boundaries

The offline fixture represents a hypothetical provider reservation. IMAP APPEND to a controlled Drafts folder with the Draft flag would require verified UIDVALIDITY and APPENDUID or unique readback, exact RFC ancestry, recipient, saved draft flags and provider thread association. Reconcile uncertain writes before any retry. Never fall back to matching a subject. SMTP cannot by itself exclude a concurrent webmail submission. Keep all real writes blocked pending provider evidence. Use a synthetic mailbox only for future approved interoperability testing.

For portal 248210928, after authorized onboarding verify existing mapping ID, primary address, archive state, company association, affirmative consent and suppression. Conflicts and duplicate identities require review. Keep evidence minimal and hashed. The offline fixture changes only in-memory test data and confers no CRM or delivery authorization.


## Cycle 27 revalidation — 17 December 2026

### Protected branch state

- develop: `ed15dded4e5f44633089930892d3d8bc826e46eb`
- staging: `963112dfbac5a97c39d5e565161c2fc1e74dbc22`
- main: `e6642bf1db0556795464f42020110da709a884f5`
- Active rulesets require one independent approval on the latest head, resolved review threads and named checks. No reviews or threads are recorded for PRs #68–#72.
- PR #68 run `49760092993` is `action_required` with zero jobs. An authorized maintainer must explicitly approve and run it. No tests have executed for #68.
- PR #69 run `49779791220` passed Test and build; its promotion and ephemeral staging jobs were skipped.
- PR #70 run `49817909902` passed the offline Access/release-safeguard job.
- PR #71 run `49818123675` and PR #72 run `49820276433` passed Test and build. Their promotion and ephemeral staging jobs were skipped.
- PR #72 performed `npm ci` and `npm audit`; the log reports 0 vulnerabilities.

### Integrated offline check

A new detached candidate composed the existing PR #70, #71 and #72 heads. Both temporary local merge commits stayed detached and unpublished; the source PR branches and protected refs were not altered. The resulting source diff from #69 head was conflict-free. The local dependency overlay did not constitute a clean lockfile install for the combined tree.

Results: 55/55 outreach cases; 139/139 Node worker/mailbox tests; 92 passed and 4 skipped in Vitest; 18/18 release tests; environment-isolation check passed; client and SSR builds passed; 50 prerendered pages, 404 and sitemap produced.

### Release sequence and stop conditions

1. An authorized maintainer must approve/run #68's blocked workflow. Review the result and verify it ran against #68's current head.
2. Obtain a qualifying independent approval on each ready-for-review current head. Resolve the PR #68–#72 approval and CI requirements before any protected merge.
3. Hold every merge to develop because the Development workflow deploys on every push to develop.
4. PR #70 is stacked on #69. After any separately authorized integration, rebase/retarget and test the final combined head; obtain fresh approval after the final push.
5. PR #71 and #72 target develop independently. Run the complete integrated workflow and resolve deployment authorization before staging promotion.
6. Do not deploy until the Cloudflare account confirms two distinct nonproduction Durable Object namespaces, Access machine applications/audiences and Worker bindings. No current Cloudflare profile or API session was available for Cycle 27 verification.
7. Do not promote staging until source commit, artifact provenance, D1 identity/bookmark, authorization, read-only smoke tests and rollback compatibility are independently verified.

### HubSpot and Hostinger gates

HubSpot reports onboarding goal COMPLETE for the task group linked to portal 248210928. This is not evidence of record-read authorization; no CRM data was accessed. Hostinger's reply-thread, draft readback and account-wide sender exclusivity contracts remain unverified. Customer mailbox writes and commercial dispatch remain disabled.


## Cycle 27 provider documentation update — 17 December 2026

Official Hostinger documentation now establishes that the Mail API has a supported draft-creation operation, and the Hostinger product page demonstrates creating a draft with `replyTo: message.id`. The API reference states its endpoint pages are generated from the live OpenAPI specification. The official SDK reference documents `inReplyTo` for sent replies and says the API copies source Message-ID/References into the sent message. Sources: [Mail API reference](https://docs.hostinger.com/emails/mail-api.md), [Email SDK reference](https://docs.hostinger.com/api-reference/email-sdks), [Hostinger Mail API overview](https://www.hostinger.com/mail-api).

This narrows the former blocker: Hostinger documents a thread-aware draft creation path, but we have not verified the exact live request schema and response/readback contract for draft parent/thread identity, nor that the saved draft exposes enough evidence to confirm RFC `In-Reply-To`/`References` and stable conversation membership. Sent-reply behavior is documented separately and does not itself prove draft readback. Account-wide sender exclusivity across API, SMTP and webmail, idempotency and ambiguous-send recovery are still unverified. No mailbox calls, customer-message reads, drafts or sends occurred. No API token was created; the provider documentation indicates Mail API tokens are separate and may be tied to a per-mailbox service/pricing plan, so any cost or entitlement must be verified before use. Continue fail-closed behavior.

### Cycle 27 OpenAPI clarification — 17 December 2026

A direct review of Hostinger's published Mail API OpenAPI 1.6.0 spec narrows the previous paragraph. REST `POST /api/v1/mailboxes/{mailboxResourceId}/drafts` returns a Drafts-folder UID and folder, but the documented `V1.Drafts.Request` schema contains recipient/display/body/attachment fields only; it has no `replyTo`, `inReplyTo`, or `References` input. The separate REST `send` request accepts `inReplyTo: {uid, folder}` and documents copying source Message-ID/References, but that operation sends and is prohibited. The marketing page's `mail.drafts.create({replyTo})` example appears to describe a higher-level SDK/interface; the exact interface and contract were not established by the REST OpenAPI. The REST API can read a saved draft by returned folder/UID using message endpoints, but its published draft request cannot establish that a created draft belongs to a source conversation. Therefore the supported documented REST API does not presently meet the required thread-aware draft contract. Keep customer draft creation fail-closed until Hostinger clarifies the product/API boundary and supplies a versioned request/readback contract. Account-wide sender exclusivity, idempotency and ambiguous-send recovery also remain unverified. Sources: [published Hostinger Mail API OpenAPI spec](https://raw.githubusercontent.com/hostinger/mail-api/main/openapi.json), [Email SDK reference](https://docs.hostinger.com/api-reference/email-sdks), [Hostinger Mail API overview](https://www.hostinger.com/mail-api).