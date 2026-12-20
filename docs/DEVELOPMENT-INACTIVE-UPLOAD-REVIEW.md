# Development inactive upload independent review

Status: local draft. Execution, registration, merges and traffic changes are outside this packet. No guarded live rollback is established.

The existing Development workflow can deploy and the standalone preflight only reads. Neither provides an authorized upload-only secret consumer. Do not approve workflow 50487249636, whose last readback was attempt 5 waiting.

## Founder prerequisites

1. For Cloudflare account ae15894c15258b20de48c9e9c524f21d, provide authoritative subscription or billing readback and ₹0 upload capacity. The account reported default_usage_model=standard and the founder previously confirmed Workers Free. The subscriptions API returned HTTP 403 with no Billing Read. Preserve both observations. Never select a usage model, enable paid features or grant Billing Write. Confirm the token will remain unexpired through the window, and confirm the GitHub job is covered by existing Actions allowance.
2. At GitHub Settings > Environments > development verify develop only, required reviewer anshulikagame, prevent self-review, and the staged entries by name. Confirm the existing Cloudflare credential can read the pinned account, Access and Worker metadata and can upload versions and assets. Its authorization does not replace this packet's command restriction. The API cannot return existing GitHub secret values. The job injects the existing key in its final protected step only. No second HMAC key, credential export, or lifecycle secret mutation.
3. Obtain separate approval for publishing and registering only this workflow and review files. GitHub manual dispatch requires workflow presence on the default branch. First inspect protected branch push triggers: develop can initiate Development and main can initiate Production. Do not use a registration-only protected push or approve a resulting deployment. A verified protected registration path, with authorization for its actual effects, is still required. No suitable existing dispatch workflow was identified.

## Independent reviewer checklist for anshulikagame

- Check the approved source and report SHA-256 values below, the exact reviewed workflow commit, the two role manifests, and the immutable CI artifact, release tree, source commit, file inventory and Worker bytes. The bootstrap and configuration recovery use identical software. For recovery from a shared defect, require a different guarded release that has passed independent compatibility tests. Historical v35 and v36 do not meet the contract.
- Verify the exact target muffin-data-dev, ID 60fb6ca74c084efc804a055e3b343364, and v35 sole allocation. The nonce coordinator is a separate unchanged Worker. Verify the parked Access app, unattached token, and existing D1 and nonce binding ownership. Review all 18 bindings and confirm sending, governance and adapters disabled. Confirm no route, cron, migration, Access-policy or traffic mutation is in this workflow.
- Confirm workflow_dispatch only, protected develop ref and run attempt 1, protected development Environment, self-review prevention, read-only GitHub permissions, and shared Development deployment concurrency group. Verify the reviewed workflow/helper files are the files that will execute and that the dispatch input matches the manifest hash below. The runner verifies the archive, per-file inventory, lockfile and candidate checksums before injecting Cloudflare secrets.
- Review the pinned Wrangler 4.166.0 code path. Versions upload uploads static assets and creates an inactive version, without creating a deployment. The wrapper logs sanitized stage results only and removes its temporary private inputs. After each upload verify exact version bytes, bindings and unchanged deployment ID and traffic. Stop on any discrepancy or partial outcome and independently read actual state before authorizing a later retry. Inactive asset input integrity is proven offline. Live asset serving and recovery acceptance require later independent approval.

## Future dispatch after separate authorization

Actions > Development inactive version upload > Run workflow > develop. Enter the independently approved development-inactive-upload.json SHA-256 as review_manifest_sha256. The maintainer starts the run and the eligible independent reviewer may approve only that upload job after inspecting its source and manifest input. Do not approve normal Development workflow runs.

For CLI operators, after approved registration use:

    gh workflow run development-inactive-upload.yml --repo muffindataonline/Muffin-Data-Online --ref develop -f review_manifest_sha256=<approved-manifest-sha256>

Require two inactive version UUIDs, v35 at 100%, parked app, unchanged policy, and no deploy event. Do not set APPROVED_ROLLBACK from an inactive upload.

## SHA-256 approval ledger
- configuration-recovery-only.json 81155639e389d80ae270fe6924e7de64ee28fbfc47563ddd12a595a911c7eea9
- development-assets.cloudflare.json d15495930b487cd3fedd4152e616f4b4cf04babd1f6da050e1934b6de76332c4
- development-assets.sha256.json 36a64cc0768c2dc53703c25cb888691089d3dd14f56354a835624c14a498262b
- development-bindings.review.json cf9a4f9cbba58d6a866dc2b6a9d844966fb3af32cacfcb031fb077fa9ce52954
- development-inactive-upload.json 755fd82056a5f9d014d465d018be7880c35575e49824a4c916e0364e7ff09d60
- development-inactive-upload.mjs 5753c1ae788c9f936ebff550f9e65e4f997f359874356898605ad5e3fab92cf4
- development-inactive-upload.yml 06f6936922d62ae93b473617c7daae4f7ed31f8b6bdce3e9c0c2f26ce9b2501e
- guarded-bootstrap.json acd5f893c5135e725520031c12c830290b2e6ff88d2981e6a31300c5a987dd15
- verify-development-assets.mjs 9b02ad0c438afbfd02324ad96873c9771469a293f90cd404be7f5b3787ea985d
