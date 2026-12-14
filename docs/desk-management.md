# Mailbox management review candidate

This bundle is disabled. The release tar contains the Worker and isolated ledger schema. Existing promotion jobs do not deploy the management bundle or create a route. Never run the ledger schema on the production CRM database.

## Boundary

The existing scheduled reader retains its two read-only tools. Management uses a separate Access application and audience. Both verified individual users can inspect eligible messages. Only interactive operators can perform independently approved changes. The business identity additionally requires BUSINESS_MANAGEMENT_ENABLED=true. Keep it false until that account is independently verified. Compute each actor digest over JSON.stringify([issuer, subject, lowerCaseEmail]) using the verified JWT claims. Never give the application direct send, forwarding, delete, dispatch, queue or reservation tools. Do not connect the management application to scheduled work.

The exact role emails belong in protected settings. Require distinct DESK_OPERATOR and DESK_BUSINESS, the precise DESK_ORIGIN, ACCESS_ISSUER, DESK_AUD, READER_AUD, the pinned SHA-256 of the closed source Message-ID in CLOSED_ID_HASH, MAILBOX_ID, MAIL_TOKEN and isolated DESK_DB. Never commit real values. Verify Access policies independently and require rejection of every other identity and audience. Disable preview URLs and public fallback hostnames.

The read path reconstructs links from Message-ID and In-Reply-To. It cannot infer omitted messages or prove completeness from a subject match. Unknown directories, missing parent fields, missing ancestors and disputed identities are held. Text is untrusted. The search response is limited to 100 matches. Threads over 12 records and missing plain text require manual review. No raw MIME or attachment download. Recipient-free drafts are preparation copies. Hostinger draft requests have no documented reply-header fields. Never represent a subject match as proof of threading.

## Approval integration required before activation

Use a private interactive verifier via INTERACTIVE_PROOF.verify(actor,reference,audience,assertionDigest). It must validate fresh human authorization for that authenticated session, deny unattended sessions and return only a boolean. No verifier or credentials are provisioned by the build. Do not replace it with a constant or identity flag.

The preview returns a fingerprint without claiming an operation. A separate reviewer must check the canonical request and private source evidence independently. Store a SHA-256 digest of a random 64-hex reference, exact fingerprint, issuer-bound operator and distinct reviewer subject hashes, approval and expiry in seconds (maximum ten minutes). Release the protected flag only after the exclusion check. The tool cannot issue its own approval. The reference by itself conveys no permission. Audit access to approval issuance separately.

On a verified recipient-free save, keep the returned draft UID and prior hash for later edits. The adapter reads the saved copy before recording success. Do not replay held or in-flight entries. Reconcile any timeout and any provider-side copy independently. Moves, flags and folder creation return submission status only. Require independent provider verification before relying on them.

## Release and rollback

Run node --test desk/*.test.mjs with the pinned dependencies and review hosted CI. Verify the candidate tree and the manifest's desk_sha256 against the bundled service. Use synthetic identities and a disposable database first. Require independent review, protected staging and production approvals, a separately authorized verifier and a provider-approved test mailbox before accepting live management. Validate session isolation, readback, version drift, rollback and provider controls. Enable read-only access first. Keep MANAGEMENT_ENABLED false until every write gate passes.

On failure remove the management route, disable both management flags and restore the previous verified version. Preserve ledger claims, receipts and holds. Do not change the reader, commercial scheduler, website notifications or production CRM. No commercial activation is implied.

## Review intake

Use desk_list and desk_read with INBOX.Drafts to find and inspect recipient-free saved copies. The requestReview operation on desk_prepare and desk_manage accepts only action, folder, uid, messageId, draftUid, priorHash, consentHash and basisHash. Pin both evidence documents by their distinct SHA-256 values. A reviewer must verify the documents before issuing the one-time approval. A hash is not consent. Use the exact unsigned founder-call wording in management.mjs with a verified optional greeting. No recipient, arbitrary delivery headers or send command can be supplied. Multi-message, uncertain, opted-out or answered sources require manual reconciliation.

A successful intake stores one immutable desk_review_hold per original thread in the isolated shared database. The result held_for_review is never an authorization. Reconcile failures manually by fingerprint and thread hash before taking further action. Never replay. No bridge from this table to commercial sending exists. Do not repurpose it as a queue. The private governance process must independently re-fetch the source, map the matching verified draft and evidence hashes, validate CRM, suppression, opt-out, current consent, delivery policy, sender exclusivity and rolling-hour history, then require its own approval, claim, thread headers and verified Sent reconciliation. Its signature policy currently differs from the unsigned draft requirement. Keep delivery off pending review and policy alignment. Do not auto-append a signature.

## Inbound monitoring candidate

The separate monitor bundle has no dispatch client. The isolated configuration declares a quarter-hour UTC trigger with MONITOR_ENABLED=false. No production trigger is provisioned. Use monitor.sql only on a dedicated monitor database. Bind MONITOR_DB, MAILBOX_ID, MAIL_TOKEN, CLOSED_ID_HASH, and the correct governance DB and CRM read token only in an approved environment. Prefer an independently enforced read-only evidence service before any production rollout. Never grant scheduled ChatGPT the management audience.

The first poll treats every unrecorded eligible message as historical review input. Process up to four new bodies per tick. Only fixed unsigned preview text can be recorded for a verified CRM link. The ledger stores internal Message-IDs and must remain private. A category is a heuristic, not evidence of consent. Holds require manual reconciliation including downstream opt-outs and prior messages. A polling pass is not a permanent clearance. Refresh thread history and eligibility independently before any action. Inspect backlog, missing ancestors, late Sent copies, stale claims and drift before activating any integration. Stop the trigger and preserve both databases on rollback.

The private calendar module is not connected or bundled with either gateway. It accepts only the pinned business organizer, requires fresh availability, independent atomic approval and a verified CRM recorder. Reserve both case and slot before creating an event. Never retry an uncertain result. No caller may substitute the founder's personal credentials. No invitations are enabled by this change.
