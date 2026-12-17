# Development and staging Access release checklist

Preparation only. A merge into develop can trigger deployment. Hold both merges until the deployment owner authorizes the change and the checks below pass.

## Verify the existing application

Use the existing Muffin Data Staging & Development application in Zero Trust → Access controls → Applications. Do not create duplicates. Verify both staging.muffindata.online and dev.muffindata.online, the single founder email Allow rule, Cloudflare IdP, 8h session, binding and HttpOnly cookies. Keep production and the mailbox gateway separate. Verify no conflicting path rules, alternate public domains, previews or workers.dev exposure. Test logged-out redirects and authenticated founder access separately on both hosts.

Read the team domain in Zero Trust Settings. The observed issuer is https://white-sun-f5cf.cloudflareaccess.com. Read the full AUD under Additional settings → AUD tag (observed suffix d644ddf7). The application UUID is not the AUD. Verify NONPROD_ACCESS_ISSUER, NONPROD_ACCESS_AUDIENCE and NONPROD_ACCESS_EMAILS against these values and the exact founder identity on both Workers. Never print credentials or assertions. These bindings are absent from both checked-in Wrangler configs. Verify deployment preserves all three before promotion. Missing configuration denies access.

Verify administrator enrollment, successful recovery and effective account enforcement separately. Do not change MFA from this procedure.

## Resolve automation access before merge

Do not add a machine to the human Allow policy. After explicit authorization, use a separate path-scoped Service Auth application per environment. Cover /release.json and /api/health, plus /internal/workflow/outreach/status in staging only. Verify path priority, exact destinations, no Bypass or broader token rules, and service credentials required on every request. Check the signed service JWT carries type app, empty sub, no email and common_name equal to the dedicated client ID. Deny access on any mismatch. Check founder UI separately. Do not use a human cookie in CI.

Provision only after approval. Keep human issuer, full application audience and single allowed email as existing remote Worker variables. The preflight compares the audience SHA-256 to the checked value. Each Worker also needs NONPROD_PROBE_CLIENT_ID and NONPROD_PROBE_AUDIENCE as remote variables, and a fresh independent 32-byte lowercase hex NONPROD_PROBE_KEY as Worker secret. Keep the Access client secret off the Worker. Do not reuse a key, client or probe audience between environments. Keep the separate staging OUTREACH_STAGING_SIGNING_KEY for status. Verify --keep-vars on a controlled target and ensure deployment output never lists identities. Compare live settings before and after deployment.

In each protected GitHub environment set PROBE_TARGET to development or staging. Protect EXPECTED_ACCESS_EMAIL, EXPECTED_PROBE_AUD, CF_ACCESS_CLIENT_ID, CF_ACCESS_CLIENT_SECRET and NONPROD_PROBE_KEY as environment secrets. Keep staging status HMAC separate. Require independent deployment approval. Use a read-only D1 scope for verification. Never copy secrets into release artifacts or logs.

The signed proof covers the URL, timestamp, nonce and status signature fields. Both verifiers must reach the same environment-specific SQLite Durable Object. Offline JWT checks cannot verify live revocation. Disable preview and alternate routes and reject redirects.

## Protected release and rollback

1. Require green Test and build, resolved threads and current independent human approval on each develop PR. Review workflow changes before approving CI. For promotion require Promotion gate, an independent current approval matching STAGING_APPROVERS and the staging environment approval. Confirm the named approval logic runs in trusted code.
2. Compare the final tree to the deployed source. The comparison 7dca3964..963112df changes 12 desk files without migration files. Recheck the actual candidate. Match the deployed-development artifact for the exact tree and verify SHA-256. Save previous Worker and scheduler version IDs, bindings, flags, route and Access evidence.
3. Verify staging D1 muffin-data-db-staging (ebf9714c-3ebc-4807-96fb-35c7fbf13ce7) using `npx --no-install wrangler d1 info muffin-data-db-staging --config wrangler.staging.jsonc`. Require storage version production and capture `npx --no-install wrangler d1 time-travel info muffin-data-db-staging --config wrangler.staging.jsonc` privately with UTC, UUID and retention window. Verify history via verify-deployment-schema.mjs rather than migrations list, which can initialize metadata. Stop on drift. Any repair or migration needs a separate reviewed plan, named nonproduction target, schema diff, verified backup, disposable rehearsal and explicit authorization. No migration or test submission in deployment.
4. After separate authorization use protected staging only. Compare deployment marker, tree, digest, Worker and scheduler versions. Verify release JSON, health, noindex, Access denial and operator access, staging-only D1, disabled sending and no active cron. Do not accept a login page as release evidence.
5. On failure stop promotion. Require an approved workflow revision that supports authenticated rollback, the prior full tree and compatible Access settings. Never assume a legacy version validates machine proofs. If compatibility is unknown, stop for incident review. Use protected Rollback with staging and the captured Worker version ID after approval. Verify scheduler separately. Verify authenticated release identity again. Worker rollback does not undo database changes. Preserve Access and require separate approval and data-loss review for any staging-only restore.

## Logging proposal only

Existing development and staging configs enable observability. Review this alternative before applying anything.

```json
{"observability":{"logs":{"enabled":true,"invocation_logs":false,"head_sampling_rate":0.05},"traces":{"enabled":false}}}
```

Allow only fixed event codes, environment and aggregate counts. Reject URLs, headers, assertions, free-form exceptions, messages, identities and customer data. Check sampled synthetic output for redaction and account usage against the included allowance before activation. Sampling alone does not redact data.

## Stacked validation and rollback admission

For the #69/#70 stack, require the Offline Access and release safeguards job on the exact two-parent merge candidate. The workflow handles pull_request only, uses read-only contents permission and no deployment environment, and does not persist Git credentials. This supplemental check cannot replace the protected develop checks. Do not integrate either branch until the combined revision is reviewed and the automatic development deployment is separately authorized.

Before rollback, an independent release owner must verify that the prior version preserves the current Access and machine contract, service bindings, disabled flags, D1 schema and tree. Only after an isolated rehearsal, set protected environment variable APPROVED_ROLLBACK to `probe-v4:<environment>:<full-worker-version-uuid>:<full-tree-sha>`. Never derive the pin solely from workflow dispatch inputs. Legacy versions without the guard must remain unpinned. If there is no compatible prior version, halt for a reviewed roll-forward or a separately approved recovery plan. A missing preflight binding blocks automated rollback and requires operator intervention. Recheck restored bindings and authenticated release identity before clearing the incident.

## Replay and revocation acceptance

The original isolate-local cache accepted replays in a second isolate. The replacement requires the PROBE_NONCES namespace on development and staging only. Two local workerd callers must produce exactly one accepted claim. Repeat on separately approved test infrastructure before release.

| Environment | Website | External script | PROBE_ENV |
| --- | --- | --- | --- |
| development | muffin-data-dev | muffin-data-probe-nonces-development | development |
| staging | muffin-data-staging | muffin-data-probe-nonces-staging | staging |

The coordinator source is worker/probe-nonces.js. The review-only configurations wrangler.probe-nonces.development.jsonc and wrangler.probe-nonces.staging.jsonc declare the initial SQLite migrations. No workflow runs them. After separate approval each private external script needs its own SQLite namespace, class ProbeNonces, initial new_sqlite_classes migration and the exact PROBE_ENV above. Require no public routes, workers.dev, previews, cron, D1, customer or provider bindings. Verify namespace IDs differ and no other scripts can invoke the class. Only after approval attach each external namespace as PROBE_NONCES to its matching website. Both remote preflight and local configuration must match. First installation requires a controlled binding bootstrap. Never skip the preflight. Production has no coordinator binding.

Each authenticated probe calls one stable named object per environment. Only a SHA-256 digest and expiration persist. No nonce reuse within the 30-second acceptance window, with five seconds future skew. The coordinator retains claims until after timestamp plus 40 seconds. It prunes during subsequent claims and by alarm. Alarm delivery may be delayed. At most 256 live rows are accepted per object. An ambiguous response consumes the claim. Reject on timeout, capacity or RPC failure and never reuse the proof. Do not change namespace, object name, digest format or authority while proofs are valid. Quiesce probes across changes and wait at least 60 seconds after the last valid issuance.

Check the actual Workers plan, shared allowance and current usage before provisioning. At 96 intervals per day with two development and four staging calls each, the illustrative load is 576 claims/day plus alarms, retries and any release checks. The two status calls include the unsigned denial test. One insert and one expiry deletion per successful claim imply about 1,152 row writes before overhead. This is a planning example, not an activation schedule. Confirm actual rows, duration and abuse limits under a controlled load. Review [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) before approval. Stop if incremental cost cannot be excluded.

Previous probe-v1 through probe-v3 releases cannot serve as automatic recovery targets. Verify the prior version also uses the same active namespace before setting a probe-v4 pin. Keep both authorities and their data intact during rollback. If no compatible release exists, leave automated rollback blocked and prepare a reviewed roll-forward.

In a controlled account, test service-token revocation with fresh and previously issued assertions, old and new JWKS keys and multiple isolates. Reject old proofs after independent key rotation and deny access if any route or alternate hostname can omit Access. An identity mismatch fixture does not demonstrate edge revocation. Keep monitoring off until these gates pass.
## Object identity and recovery rehearsal

1. Before provisioning, inventory all existing script and namespace IDs, bindings, usage and plan limits. Stop on name collisions, uncertain capacity or missing approval. The private coordinator configurations are proposals only.
2. After separately approved bootstrap, have an operator derive the ID inside a trusted isolated runtime using `PROBE_NONCES.idFromName("muffin-probes:" + APP_ENV).toString()`. Independently verify the matching account, script, namespace and environment. Never derive trust from a probe response. Pin the result as Worker variable `NONPROD_PROBE_OBJECT_ID` and protected GitHub environment variable `EXPECTED_PROBE_OBJECT_ID`. Development and staging pins must differ. A missing or changed pin denies machine requests. Preflight checks the declared pin. Only runtime verification checks the actual object.
3. Treat unexpected replacement or data loss as an incident. Halt verification and monitoring. Do not copy a new pin automatically. Preserve the original namespace, wait at least 60 seconds after stopping issuance, investigate, then require independent review before resuming. A stable ID cannot detect erasure within the same namespace.
4. Before any future staging release, verify the selected account, the staging DB UUID and schema, then capture `wrangler d1 time-travel info muffin-data-db-staging --config wrangler.staging.jsonc` in a restricted operator session. Record the bookmark privately with UTC time, DB ID and source tree. Never put recovery data in CI logs. D1 recovery does not restore Durable Object storage.
5. Build a recovery candidate from the approved guarded tree through protected CI. Record the source commit, tree, artifact SHA-256, run ID, Worker version and dependency pins. Independently compare the digest and tree with the approved release evidence. Rehearse on disposable resources with the same guard, blocked writes and synthetic probes. If no compatible pinned version exists, halt and obtain approval for a guarded roll-forward. Do not restore a database as part of a code rollback.

## Machine identity rotation

The signed muffin-probe-v2 input includes the exact configured service client ID that the Worker checks against the signed Access assertion. Changing only a client ID must invalidate previous proofs even if the signing key has not changed. Never trust a client-supplied identity header. Upgrade the CI signer and verifier together. Do not accept the previous format or pin a legacy recovery version. Pause issuers and drain outstanding probes for at least 60 seconds during rotation. Confirm an old proof is rejected under the new identity and a newly signed proof succeeds only once. Provider revocation must also be independently tested.


## PR #70 deployment preflight — implementation requirements

This section describes the code gate added on the PR #70 branch. It does not authorize changing Cloudflare, GitHub settings, or deploying.

Before either nonproduction deployment, the workflow and `scripts/ci/deploy.sh` require both a read-only Cloudflare Worker-settings check and a real authenticated HTTPS GET to that environment's existing `/api/health` endpoint. The HTTP check uses the configured Access service-token headers and signed probe proof, refuses redirects, and accepts only HTTP 200 with the expected environment header, noindex response, JSON content type, and the exact health response shape. It performs no form, D1, CRM, mail, calendar, dispatch, or other business operation. A Cloudflare login page, 401/403, unexpected status/body, or missing credential fails before `wrangler deploy`.

The existing shared Access application covers both development and staging and has a human email-only Allow rule. **Do not add a Service Auth policy to that shared application and do not reuse the production Email Desk service token.** Live automation preflight remains blocked until the Access owner establishes separately scoped, environment-specific machine authentication without broadening either hostname. A suitable design is to preserve founder human access and create separate exact-host/path applications for only the required machine GET endpoints, with Development credentials restricted to Development and Staging credentials restricted to Staging. Confirm Cloudflare's effective path precedence and that neither identity receives access to the other environment or business routes before using it.

### GitHub environment configuration (names only)

Configure each GitHub Environment independently; do not put these credentials at repository scope.

**Development environment secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`, `NONPROD_PROBE_KEY`, `EXPECTED_ACCESS_EMAIL`, `EXPECTED_PROBE_AUD`.

**Development environment variables:** `PROBE_TARGET`, `EXPECTED_PROBE_OBJECT_ID`, `DEVELOPMENT_ACCESS_AUDIENCE_SHA256`, `STAGING_ACCESS_AUDIENCE_SHA256`.

**Staging environment secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`, `NONPROD_PROBE_KEY`, `EXPECTED_ACCESS_EMAIL`, `EXPECTED_PROBE_AUD`, and the existing `OUTREACH_STAGING_SIGNING_KEY`.

**Staging environment variables:** `PROBE_TARGET`, `EXPECTED_PROBE_OBJECT_ID`, `DEVELOPMENT_ACCESS_AUDIENCE_SHA256`, `STAGING_ACCESS_AUDIENCE_SHA256`.

The two audience hash variables contain SHA-256 digests of the actual Development and Staging Access application AUDs, respectively. They are pins, not replacement AUDs. The actual Worker settings must independently contain the matching `NONPROD_ACCESS_AUDIENCE` for that environment. The code rejects missing, malformed, equal, or mismatched audience pins; it does not invent or fall back to an audience. Retrieve each AUD from its actual Access application. Keep secrets only in their matching protected GitHub Environment. Keep the existing independent deployment approvals and branch rules.

### Cloudflare Worker configuration names

For each Worker, verify `APP_ENV`, `DB`, `PROBE_NONCES`, `NONPROD_ACCESS_ISSUER`, `NONPROD_ACCESS_AUDIENCE`, `NONPROD_ACCESS_EMAILS`, `NONPROD_PROBE_OBJECT_ID`, `NONPROD_PROBE_CLIENT_ID`, `NONPROD_PROBE_AUDIENCE`, `OUTREACH_SENDING_ENABLED`, `OUTREACH_GOVERNANCE_ENABLED`, `PRIVATE_DISPATCH_ENABLED`, and `PRIVATE_DISPATCH_MODE`; verify `NONPROD_PROBE_KEY` and staging's `OUTREACH_STAGING_SIGNING_KEY` as secret bindings. Never print binding values. The workflow verifies the environment's D1 ID, coordinator script identity, disabled flags, secret-binding types, exact app issuer, email allowlist, service client and machine audience before deployment.

### Recovery

No live setting or Worker was changed by this code update. If review or CI finds a defect, add a corrective commit to this PR #70 branch or revert the relevant PR #70 commit; do not create a competing PR. Since no deployment is authorized, no Cloudflare rollback is required. If a later separately authorized deployment is started, the existing workflow must capture the previous Worker version and refuse deployment if authenticated preflight or rollback evidence is missing. Never roll back by changing bindings or Access policy without approval.
