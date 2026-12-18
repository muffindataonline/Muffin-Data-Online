# Phase 15 Development founder-access repair

**Review only.** This proposal changes no runtime code, workflow, deployment configuration, or Cloudflare resource. Independent review of this file does not authorize a version creation, traffic change, protected merge, or provisioning.

## Exact configuration delta

For the existing Development Worker `muffin-data-dev`, add only the following three plain-text bindings. Resolve values from authenticated Cloudflare readback immediately before the separately authorized operation. This proposal intentionally contains no issuer value, raw audience, or private identity.

| Binding | Old | Proposed value source |
|---|---|---|
| `NONPROD_ACCESS_ISSUER` | Absent | Exact HTTPS issuer from the existing shared Access team's authenticated settings. |
| `NONPROD_ACCESS_AUDIENCE` | Absent | Exact audience of the existing shared founder Access application. Verify its SHA-256 is `becc39b97ba6a88519a4b9a7f2cdef5499e751d6ba127d270c5ed4ac953c6f29`. |
| `NONPROD_ACCESS_EMAILS` | Absent | Exactly the single verified email in that application's founder Allow policy. Preserve the existing identity and identity provider. |

Preserve every other binding and the existing code and assets. Preserve the shared Access policy, isolated Development D1, route, disabled previews and workers.dev, no cron, and disabled commercial sending. This repair adds no Access application, service token, Worker, Durable Object namespace, or database.

## Source and bundle evidence

- The last authenticated readback identified active and latest Development version `4d97ae1e-b5d2-4c7f-a88a-1b4037e75714` (35), at 100% traffic. Abort execution if either version pointer or the baseline settings drift.
- Reuse that version's existing code and assets. Source commit `2640b5b73dc48c0c53b37280e0a44f4ff1b27a4d`, release tree `23d87d9d708494924ef53cc035a762dc5a4d2754`, deployed guard blob `5c0679f69fc37a391afc65e7438dcece8c75871a`.
- The [original build](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/50224981191) reported artifact ID `17195435809` and release archive SHA-256 `777eb5ae3d8e19a650fd932086f43a620a5e4a33bbc623d7daac25aeb50bf75c`. These identify the existing bundle and assets. The overall run failed after upload during smoke verification, so its outcome does not establish release readiness.
- A later version-only operation must explicitly use `deploy=false` and merge exactly the three entries through `env`. Send no code, assets, routes, schedules, or full replacement binding array. Capture the new version ID, verify its binding diff and unchanged bundle identity, and confirm the old version is still serving 100% before considering traffic.

## Capacity and offline validation

- Authenticated dashboard evidence on 18 December 2026 showed **Workers Free** and **Teams Free Base**, with **2/500 Access applications** and **1/1,000 service tokens** in use. The namespace inventory showed zero Durable Object namespaces. The binding-only replacement uses the existing Worker and traffic allocation. Expected incremental cost for this narrow operation is **₹0**.
- **11/11 offline tests passed** against the deployed guard blob and locked JOSE 6.3.1. The suite verified a signed founder with all three bindings, denial for each missing binding, absent assertion, wrong issuer, wrong audience, wrong identity, expired assertion, and unavailable Access keys, plus production compatibility without external requests. No live replacement was tested.

## Protected approval and live acceptance

The [Development Environment](https://github.com/muffindataonline/Muffin-Data-Online/settings/environments/29651823571/edit) is restricted to `develop`, requires `anshulikagame`, prevents self-review and disables administrator bypass. Direct Cloudflare operations do not inherit this gate. Review this exact proposal independently and record separate execution authorization for version creation and for traffic before either operation.

After a separately authorized activation, confirm the approved version receives the intended Development traffic. Verify founder HTTP 200 for `/release.json` with matching app, tree, commit, and build run. Verify anonymous root, health and release requests still receive the expected Access challenge, and a wrong identity remains denied using an authorized isolated identity or offline fixture. Verify no alternate exposure, the original isolated D1 binding, no cron, and disabled dispatch. Record sanitized statuses and version IDs. Stop if any invariant fails.

If recovery is separately authorized, the rollback target is the pre-change version `4d97ae1e-b5d2-4c7f-a88a-1b4037e75714` at 100%. It restores the fail-closed baseline, including the existing founder outage. It is not a verified guarded nonce recovery version. Preserve independent dashboard access and use a separately approved guarded roll-forward if needed.

## Non-deploying review

This feature branch adds only this Markdown file. Development deployment is triggered by a push to `develop` or a manual dispatch. The review can run ordinary pull-request CI. The separate diagnostic and production-readiness deploy workflows have path and branch filters that this proposal does not match. Do not merge this PR as a way to apply the repair.
