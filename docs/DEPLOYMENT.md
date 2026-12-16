# Muffin Data deployment: development → staging → production

One codebase, one build per release, three isolated Cloudflare Workers, each with its own database.
Same pipeline as MuffinJobs.

```text
feature/* ──PR──▶ develop ──push──▶ [Development]  test · build ONCE · migrate dev DB · deploy ─▶ https://dev.muffindata.online
                     └──PR──▶ staging ──push──▶ [Staging]  approval · same artifact · migrate staging DB ─▶ https://staging.muffindata.online
                                  └──PR──▶ main ──push──▶ [Production]  your approval · same artifact ─▶ https://www.muffindata.online
```

| | Development | Staging | Production |
|---|---|---|---|
| Worker | `muffin-data-dev` | `muffin-data-staging` | `muffin-data` (existing, unchanged) |
| Domain | dev.muffindata.online | staging.muffindata.online | www.muffindata.online (+ apex/http → 301) |
| Config | `wrangler.dev.jsonc` | `wrangler.staging.jsonc` | `wrangler.jsonc` (unchanged) |
| Branch | `develop` | `staging` | `main` |
| D1 database | `muffin-data-db-dev` | `muffin-data-db-staging` | `muffin-data-db` (never touched by CI) |
| Migrations | applied by CI | applied by CI | **you** apply them (`npm run db:migrate:remote`) |
| Form emails (Resend) | never sent | never sent | sent as today |
| Google Analytics | never loads | never loads | loads after consent, as today |
| Search engines | `noindex` + `Disallow: /` | `noindex` + `Disallow: /` | indexed as today |

## How it works
- **Build once.** Only the Development workflow runs `npm run build`. It packs `dist/` and the bundled Worker
  into one tarball with a SHA-256 checksum. Staging and production deploy that exact tarball with
  `wrangler deploy --no-bundle`, so only the config differs. (The bundle is byte-identical across the three
  configs; this has been checked.)
- **Promotion by git tree.** Merging develop → staging → main keeps the same file contents, so the git *tree*
  id is the release id. Staging only deploys a tree that already deployed to development; production only
  deploys a tree that already passed staging. A mismatched checksum stops the deploy.
- **Database safety.** Dev/staging configs must have their own D1 ids (`npm run check:envs` fails if one points
  at the production database). The production deploy only *reads* the production migration list; if a migration
  is pending it stops and asks you to apply it yourself first.
- **Traceability.** Every environment serves `/release.json` (commit, tree, build run). Every Worker version is
  tagged `rel-<tree>`.

### Verified release evidence (2026-12-11)

The following facts are reconciled from GitHub branch tips, merged PR records, Actions runs, and independently
downloaded artifacts. They supersede any earlier abbreviated checksum or inferred deployment report.

| Item | Verified value |
|---|---|
| PR #33 merge commit | `b04da66cbe245c7ced3b74d0c5a63d2487ab74be` |
| PR #34 merge commit | `b84ebad6a9b186b8b1ffaf2430db5a7e73b0d74a` |
| PR #35 merge commit | `e049ba3471b44c11a35c067caf5e676e4173cd2b` |
| Development tip | `b84ebad6a9b186b8b1ffaf2430db5a7e73b0d74a` |
| Staging tip | `e049ba3471b44c11a35c067caf5e676e4173cd2b` |
| Main tip | `f6fb2f20ed1284c859d7cf4a09f50533f17bc4df` |
| Combined git tree | `4025fe95fd84e202e00280a7ff42e07311badbfb` |
| Development run | [48786499792](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48786499792) |
| Development build job | [149988123551](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48786499792/job/149988123551) |
| Development deploy job | [149988533896](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48786499792/job/149988533896) |
| Development Worker version | `1f53ce75-e278-4f9b-8b80-063ae41605fc` |
| Development release artifact ZIP | `release-4025fe95fd84e202e00280a7ff42e07311badbfb`, artifact ID `16522567852`, 1,869,495 bytes; GitHub digest `sha256:ff37970504bfcb658df8669fec3a4d7068752794951b4838bcb92c5da0ca4bfd` |
| Inner release archive | `muffinjobs-release.tar.gz`, 1,875,045 bytes; SHA-256 `99bc4898abf1da92ed9b4868c1acd4e49956cd77602cc69b9d0126c6c5d34780` |
| Development deployment marker ZIP | `deployed-development-4025fe95fd84e202e00280a7ff42e07311badbfb`, artifact ID `16523551702`, 406 bytes |
| Staging run | [48787259641](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48787259641) |
| Staging resolve job | [149990733240](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48787259641/job/149990733240) |
| Staging deploy job | [149990811820](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48787259641/job/149990811820) |
| Staging readiness job | [149991359488](https://github.com/muffindataonline/Muffin-Data-Online/actions/runs/48787259641/job/149991359488) |
| Staging deployment marker ZIP | `deployed-staging-4025fe95fd84e202e00280a7ff42e07311badbfb`, artifact ID `16524352743`, 475 bytes; GitHub digest `sha256:d7714cd694c7a902f7d163869cecf06d3d82cb88e91863e54431fc0fd017b588` |
| Staging Worker version | `6ef261d7-4993-40e5-bb59-161be43bbd10` |
| Staging scheduler version | `8dcf68b6-f029-445c-b086-cb348e84fd7e` |

The release filename is `muffinjobs-release.tar.gz`. Its full SHA-256 was independently recomputed from the
downloaded development artifact and matched both the development marker and the staging verification. The
GitHub artifact digest above covers the enclosing Actions artifact ZIP, not the inner release tarball:

`99bc4898abf1da92ed9b4868c1acd4e49956cd77602cc69b9d0126c6c5d34780`

Source commit: `b84ebad6a9b186b8b1ffaf2430db5a7e73b0d74a`. Source artifact: development run
`48786499792`, artifact `16522567852`. Staging run `48787259641` downloaded the release artifact by run ID,
verified the same checksum, and deployed it with the staging marker above.


### What changed in the code
- `worker/index.js`: an environment wrapper around the existing Worker. Production (no `APP_ENV`) runs the
  original code path unchanged. This was verified by replaying 15 production requests (redirects, retired URLs,
  404, form storage + both emails) against the old and new Worker: identical. Dev/staging get `noindex`, a
  Disallow-all `robots.txt`, https on their own host, and form submissions that are stored but never emailed.
- `src/lib/analytics.js`: the Google tag only loads on `www.muffindata.online` / `muffindata.online`. The same
  build runs everywhere, so this keeps test traffic out of your GA4 property. (It also no longer loads on
  `localhost`.)
- `tests/environments.test.js`: 19 tests for all of the above (part of `npm test`).
- `tests/release/seo.release.js`: import changed to `@/content/pages.js` so `npm run cleanup` can run (its safety
  check mistook `@/content/pages` for the retired `pages.json`).

## One-time setup

### 0. Remove the retired calculator files (your own cleanup script)
`tests/site.test.js` fails today because the retired calculator files are still committed. Your cleanup script
removes them (28 files, none used by the live site; git keeps the history):
```powershell
npm run cleanup
npm test          # 74 passed
```

### 1. Create the two test databases
```powershell
npx wrangler d1 create muffin-data-db-dev
npx wrangler d1 create muffin-data-db-staging
```
Each prints a `database_id`. Paste them into `wrangler.dev.jsonc` and `wrangler.staging.jsonc` (replace
`PASTE-…-ID-HERE`), then check:
```powershell
npm run check:envs   # ✓ environments isolated
```

### 2. Cloudflare API tokens
Cloudflare → Profile → API Tokens → Create Token → Custom token. Account Resources: your account.
Zone Resources: Specific zone → `muffindata.online`.

| Token | Permissions |
|---|---|
| `muffin-data-ci-nonprod` | Account › Workers Scripts: Edit · Account › Account Settings: Read · Account › **D1: Edit** · Zone › Workers Routes: Edit · Zone › Zone: Read |
| `muffin-data-ci-production` | Account › Workers Scripts: Edit · Account › Account Settings: Read · Account › **D1: Read** · Zone › Workers Routes: Edit · Zone › Zone: Read |

Production needs the zone permissions because its config manages the apex + www custom domains. It only needs
D1 *Read*, so CI cannot change the production database. Account ID: Workers & Pages → right sidebar.

### 3. GitHub (repo `muffindataonline/Muffin-Data-Online`)
- **Branches:** create `develop` and `staging` from `main` (commands below).
- **Settings → Environments:**

| Environment | Deployment branches → Selected | Secrets |
|---|---|---|
| `development` | `develop` | `CLOUDFLARE_API_TOKEN` (non-prod), `CLOUDFLARE_ACCOUNT_ID` |
| `staging` | `staging` | `CLOUDFLARE_API_TOKEN` (non-prod), `CLOUDFLARE_ACCOUNT_ID` |
| `production` | **`main`** | `CLOUDFLARE_API_TOKEN` (production), `CLOUDFLARE_ACCOUNT_ID` |

  Each environment must allow exactly its own branch. On MuffinJobs, `production` not allowing `main` was the
  one thing that blocked the first production deploy.
- **Settings → Secrets and variables → Actions → Variables:** `STAGING_APPROVERS` and `PRODUCTION_APPROVERS` =
  approved GitHub usernames (comma-separate multiple people). A listed approver must actively approve the
  current PR head; the author or merge actor cannot substitute for that independent review. The staging
  approval is checked by the required `Promotion gate` status before merge and checked again before deployment.
  Production checks the same approval after merge.
- **Settings → Rules (recommended):** require PRs on `main`, `staging`, `develop`; required checks
  **Test and build** (+ **Promotion gate** on `staging`/`main`).

### 4. First release
```powershell
git checkout main; git pull
git checkout -b staging; git push -u origin staging
git checkout main; git checkout -b develop
git add -A
git commit -m "Add dev/staging/production CI/CD pipeline"
git push -u origin develop
```
Development runs: it creates and migrates the dev database, then deploys to https://dev.muffindata.online.
Then open PR `develop → staging`, get an active approval from a configured staging approver, and merge only
after `Promotion gate` passes. Repeat for `staging → main` with a configured production approver. Any separate
environment protection prompt must also be approved before that deployment can proceed.

## Day to day
Feature branch → PR into `develop` (auto-deploys to dev) → PR `develop → staging` → PR `staging → main`.

**A release with a new migration** (`migrations/0005_…sql`): dev and staging get it automatically. Before merging
`staging → main`, apply it to production yourself:
```powershell
npm run db:migrate:remote
```
If you forget, the production deploy stops safely and tells you.

## Which build is live / rollback
```powershell
curl https://www.muffindata.online/release.json
npx wrangler deployments status
```
Rollback without rebuilding: Actions → **Rollback** → environment (+ optional version id) → Run.
Or locally: `npx wrangler rollback <version-id> --message "reason"`. Rollback restores the Worker and site files,
not the database.

## Local
`npm run dev` and `npm run dev:worker` work as before (`dev:worker` uses the production config with a local
database). `npm run deploy` still deploys production directly and skips every check. Keep it for emergencies.

## Files
- **Added:** `wrangler.dev.jsonc`, `wrangler.staging.jsonc`, `scripts/check-envs.mjs`, `scripts/ci/*.sh`,
  `.github/workflows/{ci,development,staging,production,rollback}.yml`, `tests/environments.test.js`,
  `.gitattributes`, `docs/DEPLOYMENT.md`
- **Changed:** `worker/index.js`, `src/lib/analytics.js`, `tests/release/seo.release.js` (1 line), `package.json`
  (`check:envs`), `.gitignore` (`.release`)
- **Unchanged:** `wrangler.jsonc`, production database, email setup
- **Backups:** `backups/2026-12-05-pre-cicd/`
