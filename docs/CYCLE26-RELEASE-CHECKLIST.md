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

## Cycle 28 verification addendum — 17 December 2026

### Current GitHub evidence

Fresh GitHub reads confirm PRs #68–#72 remain open and unmerged at the heads listed in the founder action package. No submitted reviews or review threads were found. Runs #69 (49779791220), #70 (49817909902), #71 (50048654378), and #72 (49820276433) succeeded; #68 run 49760092993 remains `action_required` with zero jobs. No protected merge or deployment occurred.

### Candidate and test record

Detached offline candidate: commit `f393850c0d4d83753210d011ba3d2d1f0705af28`, tree `a5556a1da025b74bea8b6e27ca3198935345c7b6`; no source refs changed. Cycle 28 results: outreach 55/55, Vitest 96/96, Worker/mailbox excluding Python-backed D1 verification 276/276, release 18/18, environment isolation PASS. Full Worker/mailbox run: 276 passed, 25 D1 verification cases blocked at startup because Python is unavailable. npm is unavailable, so the combined candidate did not receive a clean `npm ci`. The installed offline dependency tree is not a substitute for a clean install.

Read-only HTTP GET checks against the existing built preview returned 200 for the home page and two known deep routes. A not-found URL returned the SPA fallback, so canonical 404 behavior is not verified. Browser navigation, hydration, and history testing was interrupted by the Computer Use physical-Escape event and was not completed. No build was regenerated.

### Account and provider blockers

HubSpot account metadata independently identifies portal 248210928 and the Muffin Data user. Current onboarding is false. CONTACT and COMPANY schema discovery reports read/write scopes available, but customer records remain unqueried until the owner explicitly starts/completes onboarding. Cloudflare live account access was unavailable; subscription/capacity, current bindings, policies, exposure, cron, MFA, and rollback remain unknown.

Hostinger's published REST draft request still has no parent-thread field. Its separate send operation accepts reply ancestry but sends mail and is prohibited. No provider-confirmed contract was found for stable draft threading/readback, cross-channel sender exclusivity, idempotency, or ambiguous-send recovery. Keep drafts and dispatch disabled.

### Next safe sequence

1. An authorized GitHub maintainer approves/runs PR #68 workflow 49760092993; inspect the actual jobs on the current head.
2. Obtain independent current-head review on each intended PR and resolve the integrated candidate and automatic-deployment dependencies before any merge.
3. Install/use npm and Python through an already authorized local toolchain, then rerun the combined clean install and the 25 D1 verification cases against disposable test resources only.
4. Complete Router browser/hydration/history checks in a safe browser session and canonical 404 validation.
5. Have the HubSpot portal owner explicitly authorize connector onboarding; then verify portal identity/read scope again before read-only CRM reconciliation.
6. Restore an authorized Cloudflare read-only connection before making any current infrastructure readiness claim.
7. Obtain versioned Hostinger clarification for the REST-versus-SDK draft threading contract and account-wide send exclusivity. No provider-dependent deadline is assumed.

No live resource was created or modified, no message or invitation was sent, UID 54 was not accessed, and additional expenditure was ₹0. Commercial status remains NO-GO.


### Cycle 28 CI and dependency finding — 17 December 2026

The updated docs are on PR #71 head `70847580ab5b622232f41ea452f0be78300959cf`. CI [run 50054463773](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/50054463773) completed successfully. Test and build passed; promotion and ephemeral staging were skipped. Logs show 269/269 Node tests, 5/5 isolated tests, successful client/SSR build, 50 prerendered pages plus 404 and sitemap, and successful built-site/release checks. The `npm ci` log also reports 5 advisories (1 moderate, 4 high) without identifying packages. Because this run is on PR #71's dependency tree and PR #72's separate historical audit covered a different tree, the exact combined lockfile remains unaudited. Before promotion, run `npm audit --json` on that exact combined candidate and review the affected packages. No source/dependency fix was made without package-level evidence.

## Cycle 29 release-gate revalidation — 17 December 2026

PR #68 remains open and unmerged at head `1ca0508261059614b7a119f2d0cfdca1f5984891`, targeting develop `ed15dded4e5f44633089930892d3d8bc826e46eb`. GitHub records two APPROVED reviews on that exact head (anshulikagame and yeskushshsonii); no review threads are open. The PR is `mergeable=true` but `mergeable_state=blocked`. The available API response does not expose last-pusher identity or collaborator permission levels. The active develop ruleset requires one approval, latest-push approval, resolved threads, an extra approval for unattributed changes, and the `Test and build` status; bypass is never.

The blocking check is run [49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993), conclusion `action_required`, zero jobs. No tests ran. CI source `.github/workflows/ci.yml` grants only read permissions on pull requests and has no Cloudflare deployment secrets on the PR job. An authorized GitHub maintainer must visit the run and select **Approve and run** if GitHub presents that control. Do not re-run the run by API. After it executes, verify the check on the same head. Merge remains held pending that check and separate explicit founder authorization; a develop merge can trigger automatic development deployment.

## Cycle 32 release and development deployment update — 17 December 2026

### Verified GitHub event

PR [#68](https://github.com/muffindataonline/Muffin-Data-Online/pull/68) is now merged. GitHub attributes the merge to `muffindataonline` at 2026-12-17 14:01:51 UTC; it was not merged by this Codex execution. Source head `1ca0508261059614b7a119f2d0cfdca1f5984891`; merge commit/develop head `14522003547d8e278ca00368595d6c3049216a94`. Run [49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993) passed Test and build on the exact source head; the promotion gate and isolated staging job were skipped.

### Automatic Development run result

Push to `develop` automatically invokes Development workflow [50070487967](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/50070487967). Build/package succeeded for tree `a257e976c7b831ac3eb810ec21b56a8005d69d46` at commit `14522003547d8e278ca00368595d6c3049216a94`, SHA-256 `f8324807dbb959bd57b80bb592d2ae976eba0b1d80caff5d6094d12d0f21a67f`. Deployment to `muffin-data-dev` succeeded; Worker version `e3cbd5cc-2e20-4f46-9751-f4092ae42bb1`, D1 binding `muffin-data-db-dev`. No staging or production workflow ran.

Preflight found all 42 canonical objects and both consent guards, with zero guards to install. Wrangler said “No migrations to apply.” Deployed flags observed in the run were governance=false, sending=false, Resend tracking=false, Hostinger inbound=false.

The Development job failed at its smoke-test step. The environment provided empty Cloudflare Access service-token variables; `/release.json` yielded no release tree, so the exact-tree assertion failed. Later page/API checks and the synthetic form POST were not reached. The run therefore created no synthetic form submission. Do not rerun the current smoke script: after its release check, it POSTs a synthetic contact form to development D1. First replace that write with read-only assertions and fail early if required Access credentials are missing. The run did not produce its deployment marker because smoke failed.

### Integration checklist

- [ ] #69–#72 are open/unmerged; #70–#72 are drafts and none has a submitted review. Prior green CI is on old PR heads/base, not the merged develop head. Compare/rebase each intended candidate and rerun required CI.
- [ ] Reconcile #72's package and lockfile patch with #68's `jose` dependency before exact audit.
- [ ] Review #69, then #70 stacked on #69; #70 removes the nonproduction write smoke and adds machine-probe controls, whose live credentials/namespaces remain unconfigured/unverified.
- [ ] Review #71 independently for calendar and offline provider recovery changes.
- [ ] Exact combined-lockfile `npm audit --json` is pending. The current Development `npm ci` says 5 advisories (1 moderate, 4 high) without package details; that is not the integrated candidate audit.
- [ ] Python-backed D1 tests are pending because no Python runtime is installed in the available Windows environment. No new tests were run in Cycle 32.

### Rollback

The Development run recorded previous Worker version `8ca2bfdc-ff1e-49d9-a5aa-426ae23bfd3f` and new version `e3cbd5cc-2e20-4f46-9751-f4092ae42bb1`. The existing Rollback workflow accepts environment and optional version ID, validates environment bindings, records before/after deployment status and rolls back the Worker; it does not roll back D1. The run applied no migrations. Do not roll back automatically; verify version availability and compatibility and obtain the appropriate approval first.

### Timeline

Estimated remaining engineering: 10–20 hours for safe read-only smoke correction, current-base candidate integration and exact dependency audit, remaining D1 tests, review fixes, and protected staging preparation. Independent reviewer and account-owner response time is additional and cannot be estimated. Production/commercial gates are separate. Commercial status: NO-GO.
