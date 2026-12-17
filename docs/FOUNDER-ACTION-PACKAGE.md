# Muffin Data founder action package

Only people with the indicated authority should perform these actions. Keep dispatch disabled. None of these decisions authorizes a merge, deployment or customer communication.

## A. GitHub approvals

**Maintainer, 5–10 minutes, no secret.** Open [run 49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993). Check the diff and workflow permissions at the current PR #68 head. If GitHub offers approval for that run, authorize only that reviewed execution. GitHub reserves this decision for authorized maintainers. Verify Test and build actually ran against the intended candidate. If the control is absent, inspect the action-required banner and account policy without relaxing it.

**Independent reviewer with write access, 20–40 minutes, no secret.** Inspect #68's review gate, #70's changes on #69, and the separate Calendar and simulation draft. Check the latest head, author and last pusher. Review the combined #69 diff again after any integration. Submit an approval only when satisfied. Automation cannot supply an independent human judgment. Verify the review remains effective under the target rules, threads are resolved and required checks passed. Keep the merge hold because pushes to develop trigger development deployment.

## B. Cloudflare infrastructure authorization

**Account owner, 10–15 minutes.** Decide separately whether to allow just the two private SQLite coordinators and environment-specific machine Access configuration. This creates persistent resources and new credentials outside the engineering mandate. Recheck Free plan, current usage, namespace inventory and the two script names in the runbook. Require zero paid upgrades and separate development and staging permissions. Approve no production binding. Secrets are involved only during subsequent approved setup. Store them directly in protected secret stores. Verify the written decision identifies exact resources, permitted routes and rollback owner. Approval alone changes no resources.

## C. HubSpot onboarding

**Portal administrator, 5–15 minutes.** Confirm portal 248210928 and authorize starting the connector onboarding flow. Choose the actual business goal and handle any owner-only consent personally. No token is requested. Business preferences and legal acceptance require a real owner. Verify onboarding reports complete for this exact portal and grant only necessary read access. Stop on billing or broader permissions.

## D. Hostinger provider confirmation

**Mailbox owner or authorized support contact, 10–15 minutes plus provider response.** Open a private support case for the Mail API v1 contract. Ask which supported draft operation preserves a source folder and UID, Message-ID, In-Reply-To and References, how to verify saved membership after revisions, and whether the provider enforces exclusive submission across API, SMTP and webmail. Ask for idempotency, Sent correlation and ambiguous HTTP 503 recovery guarantees. Only the provider can attest to account-level behavior. Request versioned documentation and isolated test instructions. No secrets, correspondence, message IDs or customer data. Verify each guarantee independently before lifting any hold.

## E. MFA and account recovery

**Cloudflare administrator, 5–10 minutes, private recovery material involved.** Verify enrolled factors and recovery options in My Profile → Authentication. Keep the working session open. Confirm the normal second factor works in a separate session and that recovery material is accessible in an approved secure store. Only the account owner can test personal recovery. Use the provider's supported recovery test under owner supervision. Never share codes or screenshots. Record only date and success or failure. Do not reset factors or change enforcement during this check.


## Cycle 27 evidence addendum — 17 December 2026

### GitHub status

PRs [#68](https://github.com/muffindataonline/Muffin-Data-Online/pull/68), [#69](https://github.com/muffindataonline/Muffin-Data-Online/pull/69), [#70](https://github.com/muffindataonline/Muffin-Data-Online/pull/70), [#71](https://github.com/muffindataonline/Muffin-Data-Online/pull/71), and [#72](https://github.com/muffindataonline/Muffin-Data-Online/pull/72) remain open. PR #70–#72 are drafts. Fresh review reads found zero submitted reviews and zero review threads on all five PRs.

Active develop, staging, and main rulesets each require one approval, approval after the latest push, resolved review threads, and their configured CI checks. PR #68's [run 49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993) ended `action_required` with no jobs; no tests ran. An authorized maintainer must use GitHub's Approve and run control for that exact workflow run. Do not retry or bypass it.

Current successful CI evidence: #69 [49779791220](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49779791220), #70 [49817909902](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49817909902), #71 [49818123675](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49818123675), and #72 [49820276433](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49820276433). The #71 and #72 promotion and ephemeral staging jobs were skipped. #72 ran `npm ci` and `npm audit`, reporting zero known vulnerabilities.

### Cycle 27 local combined candidate

A detached temporary worktree composed #70, #71, and #72 without changing their branches. The merge preview had no conflicts. Local checks passed: 55 outreach cases, 139 Node worker/mailbox tests, 92 Vitest cases with 4 skipped, 18 release tests, environment-isolation check, client build, SSR build, and prerender of 50 pages plus 404 and sitemap. The offline dependency tree was assembled from existing local installs; this is not a clean `npm ci` of the combined lockfile. No live service, database, CRM, mailbox, calendar or Cloudflare resource was used.

### Remaining account and provider gates

The current Chrome window is the Kushh profile and is not an authenticated Cloudflare dashboard. Current Cloudflare subscription, Durable Object namespace inventory/capacity, effective Access policy and live bindings remain UNKNOWN. The proposed coordinator must use distinct development and staging namespaces and needs authorized capacity evidence before any provisioning or deployment.

HubSpot onboarding reports goal status COMPLETE for the task group associated with portal 248210928. The connected status does not establish permission to read CRM records; no customer records were queried.

Hostinger still has no provider-confirmed contract for exact thread-preserving drafts, readback, Sent reconciliation or sender exclusivity. Keep customer draft creation and sending fail-closed.

### Release hold

Do not merge or deploy. Merging a change to develop can automatically deploy the development Worker. First obtain authorized workflow execution and independent current-head reviews, resolve machine-identity and coordinator provisioning prerequisites, and verify the actual account bindings. Commercial dispatch, schedules and customer communications remain disabled.


## Cycle 27 provider documentation update — 17 December 2026

Official Hostinger documentation now establishes that the Mail API has a supported draft-creation operation, and the Hostinger product page demonstrates creating a draft with `replyTo: message.id`. The API reference states its endpoint pages are generated from the live OpenAPI specification. The official SDK reference documents `inReplyTo` for sent replies and says the API copies source Message-ID/References into the sent message. Sources: [Mail API reference](https://docs.hostinger.com/emails/mail-api.md), [Email SDK reference](https://docs.hostinger.com/api-reference/email-sdks), [Hostinger Mail API overview](https://www.hostinger.com/mail-api).

This narrows the former blocker: Hostinger documents a thread-aware draft creation path, but we have not verified the exact live request schema and response/readback contract for draft parent/thread identity, nor that the saved draft exposes enough evidence to confirm RFC `In-Reply-To`/`References` and stable conversation membership. Sent-reply behavior is documented separately and does not itself prove draft readback. Account-wide sender exclusivity across API, SMTP and webmail, idempotency and ambiguous-send recovery are still unverified. No mailbox calls, customer-message reads, drafts or sends occurred. No API token was created; the provider documentation indicates Mail API tokens are separate and may be tied to a per-mailbox service/pricing plan, so any cost or entitlement must be verified before use. Continue fail-closed behavior.

### Cycle 27 OpenAPI clarification — 17 December 2026

A direct review of Hostinger's published Mail API OpenAPI 1.6.0 spec narrows the previous paragraph. REST `POST /api/v1/mailboxes/{mailboxResourceId}/drafts` returns a Drafts-folder UID and folder, but the documented `V1.Drafts.Request` schema contains recipient/display/body/attachment fields only; it has no `replyTo`, `inReplyTo`, or `References` input. The separate REST `send` request accepts `inReplyTo: {uid, folder}` and documents copying source Message-ID/References, but that operation sends and is prohibited. The marketing page's `mail.drafts.create({replyTo})` example appears to describe a higher-level SDK/interface; the exact interface and contract were not established by the REST OpenAPI. The REST API can read a saved draft by returned folder/UID using message endpoints, but its published draft request cannot establish that a created draft belongs to a source conversation. Therefore the supported documented REST API does not presently meet the required thread-aware draft contract. Keep customer draft creation fail-closed until Hostinger clarifies the product/API boundary and supplies a versioned request/readback contract. Account-wide sender exclusivity, idempotency and ambiguous-send recovery also remain unverified. Sources: [published Hostinger Mail API OpenAPI spec](https://raw.githubusercontent.com/hostinger/mail-api/main/openapi.json), [Email SDK reference](https://docs.hostinger.com/api-reference/email-sdks), [Hostinger Mail API overview](https://www.hostinger.com/mail-api).

## Cycle 28 evidence addendum — 17 December 2026

### Fresh GitHub review and CI check

All five PRs remain open and unmerged. Current heads are #68 `1ca0508261059614b7a119f2d0cfdca1f5984891`, #69 `9f0cdfa8936b39c5e119b1a684ffaf2d7646e15c`, #70 `383364efaca86a5f984096584015137bd09f8d81`, #71 `380fbdfa13e14d67b196021004d01853676afc85`, and #72 `d9b9925b83631519a561bae3899d664fb8cbd78b`. #70, #71, and #72 remain drafts. Fresh review and thread queries returned no submitted reviews and zero review threads on each PR.

Runs associated with those heads: #68 run [49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993) is still `action_required` and has no jobs; #69 [49779791220](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49779791220), #70 [49817909902](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49817909902), #71 [50048654378](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/50048654378), and #72 [49820276433](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49820276433) report success. These are PR checks only; no merge or deployment occurred. The applicable rulesets continue to require a qualifying current-head approval and required CI. An authorized maintainer must use GitHub's own approval control to run #68; independent current-head reviews are still needed before merges.

### Cycle 28 local validation

The existing detached combined candidate remains at commit `f393850c0d4d83753210d011ba3d2d1f0705af28`, tree `a5556a1da025b74bea8b6e27ca3198935345c7b6`. Its source branches and protected refs were not changed. New local results: outreach tests 55/55 passed; Vitest 96/96 passed; Worker/mailbox tests excluding the isolated Python-backed D1 verification file 276/276 passed; release tests 18/18 passed; environment-isolation check passed. Running the complete Worker/mailbox suite added 25 D1-probe cases that could not start because Python is unavailable in the Windows test environment; this is an environment prerequisite failure, not evidence those cases passed. No source defect was demonstrated.

A clean `npm ci` could not be run because npm is not available in this session. The local installed dependency tree was retained. Read-only HTTP checks against the pre-existing built preview returned 200 for `/`, `/about/`, and `/data-buying-companies/`. The not-found path served the SPA fallback and was not a 404 assertion. Browser navigation/hydration/back-forward testing was stopped by the Computer Use physical-Escape interruption and remains unverified. No build was regenerated and no live services were used.

### HubSpot identity and scope

Read-only account metadata identifies portal `248210928` as Muffin Data, with the connected user `muffindata.online@gmail.com`. The connector currently reports `onboarded=false` and asks the user before onboarding. Schema access discovery reports CONTACT and COMPANY read and write scopes as AVAILABLE; no CRM records were queried and no CRM changes were made. Before record reconciliation, the portal owner must expressly start/complete the connector onboarding; then re-check the read-only scope and perform the authorized reconciliation. Do not use write access.

### Cloudflare and operational holds

No authenticated Cloudflare account/API session was available for this cycle. Current subscription, Durable Object capacity/namespaces, live bindings, Access policy, routes, cron, MFA and rollback state are UNKNOWN; prior dashboard observations are historical only. Hostinger's published REST draft schema still lacks a documented parent/thread field; the higher-level `replyTo` example is not a verified REST contract. Keep draft creation and sending fail-closed. Commercial dispatch remains disabled. No messages, invitations, live database/CRM writes, provisioning or expenditure occurred.


### Cycle 28 CI follow-up — 17 December 2026

The documentation update reached PR #71 head `70847580ab5b622232f41ea452f0be78300959cf`. CI run [50054463773](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/50054463773) completed successfully: the Test and build job passed; Promotion gate and ephemeral staging jobs were skipped. The job log reports 269/269 Node tests and 5/5 isolated tests, successful client/SSR build, 50 prerendered pages plus 404 and sitemap, and successful built-site/release checks. During `npm ci`, npm reported 5 advisories (1 moderate, 4 high); the run did not print affected packages and did not fail on this warning. Do not infer these are fixed by PR #72's separate earlier audit. Run `npm audit --json` against the exact combined candidate lockfile and review affected packages before promotion. No source or dependency files were changed for this finding.

## Cycle 29 PR #68 gate evidence — 17 December 2026

Fresh GitHub evidence: PR [#68](https://github.com/muffindataonline/Muffin-Data-Online/pull/68) is open, not a draft, mergeable in terms of conflicts but `mergeable_state=blocked`, head `1ca0508261059614b7a119f2d0cfdca1f5984891`, base `develop` at `ed15dded4e5f44633089930892d3d8bc826e46eb`. GitHub records APPROVED reviews by `anshulikagame` at 2026-12-17 12:54:50Z and `yeskushshsonii` at 12:55:03Z; both review records target the exact current head. The commit author and committer are `muffindataonline`, distinct from these reviewers. No review threads exist. The available API response does not expose the actual last-pusher identity or collaborator permission level; branch rules require one approval after the last push and the founder supplied screenshot evidence says both reviewers have write access.

The active develop ruleset requires one approval, latest-push approval, resolved threads, extra approval for unattributed changes, and `Test and build`; bypass is `never`. The current check is still blocked because workflow run [49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993) has conclusion `action_required`, zero jobs, and no test result. This run uses `.github/workflows/ci.yml`, whose PR job requests read-only contents/actions/pull-requests permissions and contains no Cloudflare deploy secrets. On a PR targeting develop, the promotion gate is skipped; no deployment occurred. Required maintainer action: open that run and use GitHub's **Approve and run** control if offered. Do not invoke a rerun API or bypass the control. Even after CI passes, require separate explicit founder authorization before any merge, because merging into develop triggers the development deployment workflow.

## Cycle 32 verified update — 17 December 2026

### PR #68 and development release

GitHub now records PR [#68](https://github.com/muffindataonline/Muffin-Data-Online/pull/68) as merged by `muffindataonline` at 2026-12-17 14:01:51 UTC. This merge was external to this execution. Its source head was `1ca0508261059614b7a119f2d0cfdca1f5984891`; merge commit and current develop head are `14522003547d8e278ca00368595d6c3049216a94`. Its prior approvals were on that exact head. Required Test and build run [49760092993](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/49760092993) passed on that head; promotion and isolated staging jobs were skipped.

The merge automatically triggered [Development run 50070487967](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/50070487967). Build/package passed for tree `a257e976c7b831ac3eb810ec21b56a8005d69d46`, commit `14522003547d8e278ca00368595d6c3049216a94`, inner release SHA-256 `f8324807dbb959bd57b80bb592d2ae976eba0b1d80caff5d6094d12d0f21a67f`. The deploy step succeeded to Worker `muffin-data-dev`, version `e3cbd5cc-2e20-4f46-9751-f4092ae42bb1`; it reported the development-only D1 binding `muffin-data-db-dev`. The run did not deploy staging or production.

Development deployment preflight reported all 42 canonical objects and both consent guards present (zero missing guards), then Wrangler reported no migrations to apply. The Worker output showed `OUTREACH_GOVERNANCE_ENABLED=false`, `OUTREACH_SENDING_ENABLED=false`, `RESEND_DELIVERY_TRACKING_ENABLED=false`, and `HOSTINGER_INBOUND_ENABLED=false`.

The workflow's final smoke step failed: the job environment contained empty `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` values; the release endpoint returned no tree, so the expected tree check failed. The step stopped before checking pages, API health, or submitting the synthetic form. No form submission occurred in this run. The current develop smoke script would submit a synthetic form to the development D1 if the release check passes; do not rerun it until the smoke is read-only. The deployment marker/artifact was skipped after the failed smoke.

### Current candidate and remaining release work

PRs #69–#72 remain open and unmerged; #70–#72 remain drafts. Their last CI runs are historical on heads based on the former develop SHA `ed15dded4e5f44633089930892d3d8bc826e46eb`; no submitted reviews or unresolved threads were returned for them. Current develop is two commits ahead of their common base. #70 is stacked on #69. Rebase/recompose and rerun protected candidate checks before relying on prior green checks.

Recommended review sequence: (1) reconcile #72's dependency changes with #68's `jose` addition and audit the resulting lockfile; (2) revalidate #69's human Access guard on the integrated tree; (3) integrate/review #70 on top of #69 because it addresses machine probes and removes release-time D1 writes; (4) review #71's independent calendar and offline-provider safeguards. Each develop merge can auto-deploy to development, so first make the development smoke check non-writing and ensure its Access credentials are correctly available.

### Exact dependency and local test limitations

The available development `npm ci` log reports five advisories (one moderate, four high) but does not identify affected packages. That deployment used the current develop lockfile, not the recomposed #69–#72 lockfile. The detached combined candidate previously recorded at commit `f393850c0d4d83753210d011ba3d2d1f0705af28`, tree `a5556a1da025b74bea8b6e27ca3198935345c7b6`, is unchanged and clean, but predates the new develop merge. The current Windows session has Node only: no npm CLI/package and no installed Python runtime. Thus the exact integrated `npm audit --json` and Python-backed D1 test cases remain unrun; do not represent the advisory count as an exact combined-lockfile audit.

### Founder/maintainer actions

- In GitHub Settings → Environments → `development` → Environment secrets, verify or add the Access service-token ID and secret under the exact names `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`. Never send their values in chat. First make the smoke verification read-only and fail before deploy when required authentication configuration is absent.
- Have an eligible reviewer review the current integrated heads of #69–#72 after rebasing/recomposition; the existing historical CI results do not cover the changed develop base.
- Do not authorize a smoke rerun until it cannot submit to D1. Staging and production remain separate future release approvals.

### Updated effort estimate

Engineering: 2–4 hours to make Development smoke verification read-only and add auth preflight; 3–6 hours to rebase/recompose, audit the exact lockfile, run the complete candidate and D1 tests once npm/Python are available; 3–6 hours for independent security review and nonproduction Access/binding verification; 2–4 hours for a separately approved staging release and smoke validation. Approximate critical path: 10–20 engineering hours, excluding human review and provider/account waiting. Production and commercial launch remain blocked by separate release and operational gates.
