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

The signed proof covers the URL, timestamp, nonce and status signature fields. Replay rejection is isolate-local. Do not claim global single use or instant revocation from offline JWT checks. Before release, prove Access rejects revoked credentials on every hostname and blocks session reuse. Test cross-isolate replay in a controlled environment. If global single use is mandatory, require approved atomic coordination outside the business databases before activation. Disable preview and alternate routes and reject redirects.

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

Before rollback, an independent release owner must verify that the prior version preserves the current Access and machine contract, service bindings, disabled flags, D1 schema and tree. Only after an isolated rehearsal, set protected environment variable APPROVED_ROLLBACK to `probe-v1:<environment>:<full-worker-version-uuid>:<full-tree-sha>`. Never derive the pin solely from workflow dispatch inputs. Legacy versions without the guard must remain unpinned. If there is no compatible prior version, halt for a reviewed roll-forward or a separately approved recovery plan. A missing preflight binding blocks automated rollback and requires operator intervention. Recheck restored bindings and authenticated release identity before clearing the incident.

## Replay and revocation acceptance

A synthetic second isolate accepted the original proof in testing. Never interpret local nonce filtering as global replay protection. Before enabling automated probes, require independently approved linearizable nonce consumption, for example a dedicated environment-specific Durable Object with atomic insert-if-absent and bounded expiry. No customer data or signed request material belongs there. Use a digest of the environment, client ID and nonce. Expire entries only after the full accepted window including clock skew. Reject on timeouts, partitions or full capacity. No resource is provisioned by this change.

In a controlled account, test service-token revocation with fresh and previously issued assertions, old and new JWKS keys and multiple isolates. Reject old proofs after independent key rotation and deny access if any route or alternate hostname can omit Access. An identity mismatch fixture does not demonstrate edge revocation. Keep monitoring off until these gates pass.
