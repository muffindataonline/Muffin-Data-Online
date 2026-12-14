#!/usr/bin/env bash
# Uploads the already-built release (.release/worker/index.js + dist/) to ONE environment's Worker.
# Never builds: the Worker is uploaded with --no-bundle, exactly as it was bundled in the release.
# Database: development/staging get migrations/ applied to THEIR OWN D1 database first.
#           Production's database is never changed here: if it has pending migrations, the deploy
#           stops and asks you to apply them yourself (npm run db:migrate:remote).
# DRY_RUN=1 checks everything and stops before changing anything.
# Usage: CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… TREE=… SHA256=… COMMIT=… RUN_ID=… scripts/ci/deploy.sh <development|staging|production>
set -euo pipefail
node scripts/check-release-identity.mjs

ENV_NAME="${1:?environment}"
: "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}" "${TREE:?}" "${SHA256:?}" "${COMMIT:?}" "${RUN_ID:?}"
case "$ENV_NAME" in
  development) CONFIG=wrangler.dev.jsonc;     WORKER=muffin-data-dev ;;
  staging)     CONFIG=wrangler.staging.jsonc; WORKER=muffin-data-staging ;;
  production)  CONFIG=wrangler.jsonc;         WORKER=muffin-data ;;
  *) echo "::error::unknown environment $ENV_NAME"; exit 1 ;;
esac
export WRANGLER_SEND_METRICS=false
W() { npx --no-install wrangler "$@"; }

# Refuse to deploy if any config is mixed up (e.g. dev config pointing at the production database).
node scripts/check-envs.mjs --env="$ENV_NAME"
[ -f .release/worker/index.js ] && [ -f dist/release.json ] || { echo "::error::no verified release in the working tree"; exit 1; }
[ "$(jq -r .tree dist/release.json)" = "$TREE" ] || { echo "::error::dist/ is not release $TREE"; exit 1; }

if [ "$ENV_NAME" = production ]; then
  echo "Checking the production database for pending migrations (read-only)…"
  if ! LIST="$(W d1 migrations list DB --remote --config "$CONFIG" 2>&1)"; then
    echo "$LIST"; echo "::error::Could not read production migrations. Give the production API token D1: Read."; exit 1
  fi
  echo "$LIST"
  if ! grep -qi "no migrations to apply" <<<"$LIST"; then
    echo "::error::The production database has migrations that are not applied yet. Apply them yourself first (npm run db:migrate:remote), then re-run this job. The pipeline never changes the production database."
    exit 1
  fi
elif [ -n "${DRY_RUN:-}" ]; then
  echo "DRY_RUN: would install and verify the consent guards, then apply migrations/ to the $ENV_NAME database"
else
  node scripts/ci/install-nonproduction-consent-guards.mjs "$ENV_NAME"
  echo "Applying migrations to the $ENV_NAME database (never production)…"
  W d1 migrations apply DB --remote --config "$CONFIG"
fi

# Remember what is live now, so it can be rolled back to without rebuilding.
PREVIOUS="$(W deployments status --config "$CONFIG" --json 2>/dev/null \
  | jq -r '(.versions // [])[0] | (.version_id // .versionId // .id // empty)' 2>/dev/null || true)"
echo "Previous $WORKER version: ${PREVIOUS:-none (first deploy?)}"
echo "previous_version=${PREVIOUS}" >> "${GITHUB_OUTPUT:-/dev/null}"

W deploy .release/worker/index.js \
  --no-bundle \
  --config "$CONFIG" \
  --tag "rel-${TREE:0:12}" \
  --message "tree ${TREE:0:12} commit ${COMMIT:0:12} sha256 ${SHA256:0:16} run ${RUN_ID}" \
  ${DRY_RUN:+--dry-run}

CURRENT="$(W deployments status --config "$CONFIG" --json 2>/dev/null \
  | jq -r '(.versions // [])[0] | (.version_id // .versionId // .id // empty)' 2>/dev/null || true)"
echo "New $WORKER version: ${CURRENT:-unknown}"
echo "version=${CURRENT}" >> "${GITHUB_OUTPUT:-/dev/null}"
