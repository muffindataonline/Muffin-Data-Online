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

The candidate monitor has no delivery credential or send method. Only the isolated configuration has a quarter-hour trigger. Both configurations default to disabled. Set up monitor.sql only on a separate monitor database. Never bind production data to the test environment. An approved installation needs MONITOR_DB, MAILBOX_ID, MAIL_TOKEN and CLOSED_ID_HASH. Bind GOVERNANCE_DISPATCH only to PrivateDispatch and provision a separate PRIVATE_MONITOR_KEY at both ends. The monitor never receives the scheduler key, transport key, CRM credential or governance database.

The read-only assessInbound method is off unless MONITOR_ASSESSMENT_ENABLED is true. It accepts only UID, digest, sender hash, fixed category and preview hash, with the closed identity pinned on both sides. It checks the genuine mapping, local holds, earlier replies, alias collisions, duplicate flags and current CRM evidence. Only a verified link with no local conflict reaches evidence_required. This stores a fixed unsigned preview in the isolated ledger. No result authorizes a send. Reconcile historical, ambiguous or blocked items independently. The absence of a D1 hold cannot prove consent, a unique company or complete provider suppression. Do not feed this ledger into a sender. The dispatcher still requires independent proof of eligibility, provider isolation and its own immutable approval, reservation, last-mile recheck and reconciliation.

A poll takes a complete header snapshot, holds missing ancestry, limits new body inspections to four and treats HTML or truncated bodies as uncertain. Transient read errors allow two retries with backoff. Longer provider pauses defer work. Failed or unknown writes are never retried. Before enabling a trigger, verify successive slots, backlogs, incomplete snapshots, holds, late Sent copies, stale claims and duplicate schedules against synthetic data. Stop the trigger and preserve both ledgers on rollback.

## Read-only operator reports

The existing reader remains separate. With its own MONITOR_DB binding the authenticated desk exposes aggregate monitoring status. The governance report requires DESK_REPORT_ENABLED on governance, a distinct PRIVATE_REPORT_KEY on both sides and a private service binding. It returns only six numeric fields for CRM and ledger oversight. The checkpoint time is in Unix seconds. A missing checkpoint holds the report. Neither role may use scheduler, transport or each other's keys. Provision unique high-entropy secrets only in an approved environment.

The availability tool requires CALENDAR_READ_ENABLED, BUSINESS_CALENDAR and CALENDAR_READ_TOKEN with read-only calendar-list and free/busy permissions. It verifies the pinned primary business calendar, owner role and Meet capability. It returns the requested times and availability only. Never give the desk meeting-write credentials. Invitation handling remains separate and requires a delegated credential, approval claim, unique case and slot, event readback and CRM evidence. Never retry an uncertain result.

## Evidence for release

CI runs a limited credential-pattern and direct-route check, validates component hashes (including the transport) and writes candidate evidence to its summary. Use the push archive for isolated tests. A pull request run may use a synthetic merge commit. Verify the actual promoted tree and upstream deployment marker separately. The diagnostic-staging environment retains its protection. An isolated test run grants no production permissions. Never use the new verifier to restore older archives that used a different manifest schema. Pair each rollback artifact with the trusted verifier from its release.
