# Private dispatch cutover — release specification

Status: design only; no dispatch enabled. The scheduled private Cloudflare component is the sole intended automated commercial sender. Chat-based monitoring and drafting must never reserve or send. Existing public gateway routes must not provide a parallel dispatch path.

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

This specification contains no production credentials or customer records. It is not executable code or proof of readiness.
