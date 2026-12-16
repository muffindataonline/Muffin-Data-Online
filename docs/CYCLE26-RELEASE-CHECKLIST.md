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
