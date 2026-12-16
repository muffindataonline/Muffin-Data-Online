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
