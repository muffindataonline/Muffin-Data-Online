# Development and staging Access remediation

**Status: prepared, not applied.** No Cloudflare Access application, policy, account MFA, Worker variable, or deployment was changed.

## Scope and prerequisites

Protect these separate self-hosted public hostnames before another Worker deployment:

- `dev.muffindata.online` → Worker `muffin-data-dev`
- `staging.muffindata.online` → Worker `muffin-data-staging`

Use a separate Access application per hostname and exact-email allow policies. Do not include the production apex or `www` hosts. Do not add public path overrides, service-token bypasses, or broad email-domain rules. Confirm the identity-provider ID, exact authorized operator email addresses, and each application's resulting AUD tag in the account before filling placeholders.

## API schema checked

The current Cloudflare Access application API accepts a `self_hosted` application with a required `domain`, and a `destinations` list. The legacy `self_hosted_domains` property is deprecated; use `destinations`. Policies may be referenced by policy UUID or supplied inline. The reusable policy API requires a decision and an include array. An exact email include takes the form `{ "email": { "email": "person@example.com" } }`. The example below intentionally contains no account identifiers or real identities and has not been submitted.

1. Create a reusable Access policy using `POST /accounts/{account_id}/access/policies`:

```json
{
  "name": "Muffin Data staging operators",
  "decision": "allow",
  "include": [
    { "email": { "email": "<authorized-operator-email>" } }
  ]
}
```

This exact-email policy payload uses only schema-confirmed fields. MFA is handled separately through account administrator enrollment and enforcement; do not add an unverified MFA policy selector.

2. Create one application per environment using `POST /accounts/{account_id}/access/apps`, replacing `domain`, `uri`, and policy UUID with the verified environment-specific values:

```json
{
  "name": "Muffin Data Staging",
  "type": "self_hosted",
  "domain": "staging.muffindata.online",
  "destinations": [
    { "type": "public", "uri": "staging.muffindata.online" }
  ],
  "policies": ["<staging-policy-uuid>"],
  "session_duration": "1h",
  "app_launcher_visible": false
}
```

Create an equivalent development app targeting only `dev.muffindata.online` and a separate exact-email policy. Read back the application and policy after creation; verify no bypass/public overrides, exact host coverage, policy order, identity provider, MFA requirement, and returned AUD. Never expose the AUD or identity allowlist in public logs; store the non-secret issuer, AUD and allowlist as the dedicated Worker variables `NONPROD_ACCESS_ISSUER`, `NONPROD_ACCESS_AUDIENCE`, and `NONPROD_ACCESS_EMAILS` only after the founder has approved the exact identities. These values are not currently configured in `wrangler.dev.jsonc` or `wrangler.staging.jsonc`.

## Founder account MFA

The founder or Cloudflare Super Administrator should open **My Profile → Authentication** and enroll at least two supported factors (for example, an authenticator app and a security key), then save recovery codes securely. A Super Administrator should then open the Cloudflare account's **Members** page, verify each administrator's 2FA status, and enable **2FA Enforcement** for the account. Verify the effective setting and enrolled administrators before changing any Access or deployment control. Codex did not perform these account-level changes.

## Staging release, backup and rollback runbook

1. Require an eligible independent review of the exact proposed head and all required CI checks. A workflow showing `action_required` has not run; an authorized repository maintainer must approve and start that CI run. Do not use alternate accounts or bypass protection.
2. Confirm `staging` merge SHA, exact tree, development-tested release artifact and SHA-256 provenance. Wait for the normal staging environment approval; do not manually deploy from the dashboard.
3. Before deployment, record the current staging Worker version and capture the staging D1 database's current Time Travel bookmark/restore point from Cloudflare's supported D1 tooling. Record the database ID and timestamp; do not run schema-changing SQL. Confirm production DB and release identifiers are distinct.
4. Confirm both Access applications/policies are active and exact; set the non-secret issuer, app AUD and exact authorized email allowlist on each environment without placing them in repository files. Do not deploy while any value or policy is missing.
5. Run protected staging deployment; verify the deployment's source commit and artifact digest match the approved release.
6. Smoke-test no assertion, malformed assertion, wrong identity, wrong AUD, wrong issuer, expired assertion, valid operator, isolated staging D1 identity, flags off, no cron, and no production route changes. Do not write to real customer mail or live CRM.
7. Roll back via the protected staging workflow to the recorded previous Worker version. Do not remove Access to make rollback work. If a D1 change is ever introduced separately, restore only from a reviewed staging database bookmark after independent approval; this code change has no migration and must not require a database restore.

Rollback through the protected Worker deployment workflow to the previously verified staging version. Restore only the matching staging Access app/policy configuration if the deployment is rolled back; do not remove Access protection as a rollback shortcut. Keep the old application version and configuration evidence until a protected rollback is verified.

## Schema references

- [Cloudflare Access application create API](https://developers.cloudflare.com/api/zero-trust/access/applications/methods/create/)
- [Cloudflare Access reusable policy create API](https://developers.cloudflare.com/api/zero-trust/access/policies/methods/create/)
- [Cloudflare Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
