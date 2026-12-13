# Isolated reply validation

The branch CI verifies an immutable archive. Approval in diagnostic-staging permits a fresh GitHub runner to download it, check the inner SHA-256 and tree, start the packaged Workers with disposable local D1, check disabled delivery and run synthetic tests. No deploy token is referenced. No remote Worker, shared staging site, mailbox, flags or database is changed. Dispose of the runner to roll back. This run does not create a promotion marker.

## Delivery boundary

Website team alerts and customer acknowledgements stay on the existing transactional path. The private reply path has no permission to call that sender. Review and isolate sender identities and credentials before release. The gateway remains read-only.

PrivateDispatch.run authenticates the scheduler, requires controlled_reply and one immutable approved reply ID, checks the live CRM link and mailbox window, then reserves through the shared ledger. The transport rechecks the thread and latest Sent state before calling REPLY_AUTHORITY.authorizeReply. A D1 conditional update consumes a single claim. Lost responses stay held for reconciliation. An accepted submission still requires matching Sent evidence.

EXCLUSIVE_OUTBOUND.submitExclusive must own atomic acceptance for the outbound identity. Inputs are sender, reference, original thread identifier and the server-built payload. A successful response must include accepted=true, the exact reference and a lowercase SHA-256 digest of UTF-8 JSON.stringify([sender, reference, thread, payload]) preserving received field order. This binds a trusted service receipt to the request. It cannot prove exclusive control over other channels. Controlled replies require the marker search and original In-Reply-To search to each return exactly one identical Sent UID and Message-ID. A visible competing reply blocks reconciliation. Index delays can still hide a later copy. No fallback to direct sending is permitted. Both new bindings are deliberately absent from deployed configuration. The simulated provider only tests the contract.

## Provider acceptance test

In a provider-approved sandbox, race the automated request against Webmail, SMTP and an independent API credential separately. Start each competitor after the final Sent read and before the first delivery response. Repeat with different references, lost responses and a delayed Sent index. Inspect independent provider acceptance logs for each attempt. Require either a denied direct submission or one atomic winner, including the rolling-hour restriction across distinct threads. Any second acceptance, missing audit data or unavailable sandbox blocks activation. Do not use a live customer thread.

A different delivery provider requires exclusive control of the reply identity and prevention of competing replies from the original mailbox. A different subdomain alone cannot establish this. Website notification templates and sender permissions must remain separate from replies. Verify both team notifications and customer acknowledgements with intercepted requests before and after the change.

## Before enabling a real provider

1. Demonstrate that independent Webmail, authenticated SMTP, other API credentials, sending integrations and manual sessions cannot submit as the controlled sender outside the same atomic gate. If this cannot be enforced for the existing identity, keep automated delivery closed. Changing the sender requires separate review of reply routing, Sender, Sent evidence, DNS and opt-outs.
2. Bind the authority and delivery service only in an approved isolated environment. Rehearse racing submissions, replay, suppression changes, timeout, rollback and delayed Sent indexing with synthetic identities. Require one acceptance at most and hold uncertain, missing or multiple receipts. Verify that no active credential permits bypass.
3. Require review of the exact release, a matching promoted archive, current consent and suppression evidence, and explicit activation approval. Roll back with delivery disabled and all ledger evidence intact. Never replay historical replies.
