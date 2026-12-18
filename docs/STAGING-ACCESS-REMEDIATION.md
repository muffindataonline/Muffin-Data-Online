# Development and staging Access release checklist

Preparation only. A merge into develop can trigger deployment. Hold both merges until the deployment owner authorizes the change and the checks below pass.

## Verify the existing application

Use the existing Muffin Data Staging & Development application in Zero Trust → Access controls → Applications. Do not create duplicates. Verify both staging.muffindata.online and dev.muffindata.online, the single founder email Allow rule, Cloudflare IdP, 8h session, binding and HttpOnly cookies. Keep production and the mailbox gateway separate. Verify no conflicting path rules, alternate public domains, previews or workers.dev exposure. Test logged-out redirects and authenticated founder access separately on both hosts.

Read the team domain in Zero Trust Settings. The observed issuer is https://white-sun-f5cf.cloudflareaccess.com. Read the full AUD under Additional settings → AUD tag (observed suffix d644ddf7). The application UUID is not the AUD. Verify NONPROD_ACCESS_ISSUER, NONPROD_ACCESS_AUDIENCE and NONPROD_ACCESS_EMAILS against these values and the exact founder identity on both Workers. Never print credentials or assertions. These bindings are absent from both checked-in Wrangler configs. Verify deployment preserves all three before promotion. Missing configuration denies access.

Verify administrator enrollment, successful recovery and effective account enforcement separately. Do not change MFA from this procedure.

## Resolve automation access before merge

The smoke script supports CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET. The current founder policy does not grant machine access. The guard requires a verified user email and subject. The signed Email Desk status script only supplies the staging signature and rejects redirects. Synthetic fixtures inject a user JWT and do not establish live CI access.

Hold deployment until an independently reviewed probe design works at both layers. Prefer a private read-only release/health probe with a dedicated machine identity, exact audience and path, plus a separate founder session for protected UI checks. Keep status HMAC validation. Never forward human cookies to CI or accept login redirects as smoke success. No bypass policy. Verify a wrong principal, invalid assertion and unapproved path fail closed. The current smoke script posts a synthetic contact and requires separate write authorization or a reviewed read-only replacement.

## Protected release and rollback

1. Require green Test and build, resolved threads and current independent human approval on each develop PR. Review workflow changes before approving CI. For promotion require Promotion gate, an independent current approval matching STAGING_APPROVERS and the staging environment approval. Confirm the named approval logic runs in trusted code.
2. Compare the final tree to the deployed source. The comparison 7dca3964..963112df changes 12 desk files without migration files. Recheck the actual candidate. Match the deployed-development artifact for the exact tree and verify SHA-256. Save previous Worker and scheduler version IDs, bindings, flags, route and Access evidence.
3. In an authorized protected runner, confirm account and staging DB binding muffin-data-db-staging (ebf9714c-3ebc-4807-96fb-35c7fbf13ce7). Run `npx --no-install wrangler d1 migrations list DB --remote --config wrangler.staging.jsonc` and `npx --no-install wrangler d1 time-travel info muffin-data-db-staging --config wrangler.staging.jsonc`. Save bookmark, UTC time and DB UUID privately. Review the consent guard repair plan and pending migrations. deploy.sh can change triggers and applies migrations before Worker deployment. Stop for any unapproved write or incompatible schema.
4. After separate authorization use protected staging only. Compare deployment marker, tree, digest, Worker and scheduler versions. Verify release JSON, health, noindex, Access denial and operator access, staging-only D1, disabled sending and no active cron. Do not accept a login page as release evidence.
5. On failure stop promotion. Use protected Rollback with staging and the captured Worker version ID after approval. Verify scheduler separately. Verify authenticated release identity again. Worker rollback does not undo database changes. Preserve Access and require separate approval and data-loss review for any staging-only restore.

## Logging proposal only

Existing development and staging configs enable observability. Review this alternative before applying anything.

```json
{"observability":{"logs":{"enabled":true,"invocation_logs":false,"head_sampling_rate":0.05},"traces":{"enabled":false}}}
```

Allow only fixed event codes, environment and aggregate counts. Reject URLs, headers, assertions, free-form exceptions, messages, identities and customer data. Check sampled synthetic output for redaction and account usage against the included allowance before activation. Sampling alone does not redact data.
