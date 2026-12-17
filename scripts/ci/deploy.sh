#!/usr/bin/env bash
# Uploads the already-built release (.release/worker/index.js + dist/) to ONE environment's Worker.
# Never builds: the Worker is uploaded with --no-bundle, exactly as it was bundled in the release.
# Verify schema only. Never install triggers or run migrations during deployment.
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
W() { env -u CF_ACCESS_CLIENT_ID -u CF_ACCESS_CLIENT_SECRET -u NONPROD_PROBE_KEY -u EXPECTED_ACCESS_EMAIL -u EXPECTED_PROBE_AUD -u DEVELOPMENT_ACCESS_AUDIENCE_SHA256 -u STAGING_ACCESS_AUDIENCE_SHA256 npx --no-install wrangler "$@"; }

# Refuse to deploy if any config is mixed up (e.g. dev config pointing at the production database).
node scripts/check-envs.mjs --env="$ENV_NAME"
[ -f .release/worker/index.js ] && [ -f dist/release.json ] || { echo "::error::no verified release in the working tree"; exit 1; }
[ "$(jq -r .tree dist/release.json)" = "$TREE" ] || { echo "::error::dist/ is not release $TREE"; exit 1; }

EXTRA=()
if [ "$ENV_NAME" != production ]; then
  node scripts/ci/probe-bindings.mjs "$ENV_NAME"
  EXTRA+=(--keep-vars)
fi

node scripts/ci/verify-deployment-schema.mjs "$ENV_NAME"

# Remember what is live now, so it can be rolled back to without rebuilding.
PREVIOUS="$(W deployments status --config "$CONFIG" --json 2>/dev/null \
  | jq -r 'select((.versions | length) == 1) | .versions[0] | (.version_id // .versionId // .id // empty)' 2>/dev/null || true)"
echo "Previous $WORKER version: ${PREVIOUS:-none (first deploy?)}"
echo "previous_version=${PREVIOUS}" >> "${GITHUB_OUTPUT:-/dev/null}"

if [ "$ENV_NAME" != production ] && [ -z "${DRY_RUN:-}" ]; then
  [[ "$PREVIOUS" =~ ^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$ ]] || { echo "::error::Missing rollback version"; exit 1; }
fi
if [ "$ENV_NAME" != production ] && [ -z "${DRY_RUN:-}" ]; then
  node scripts/ci/access-probe.mjs preflight "$ENV_NAME"
fi

W deploy .release/worker/index.js "${EXTRA[@]}" \
  --no-bundle \
  --config "$CONFIG" \
  --tag "rel-${TREE:0:12}" \
  --message "tree ${TREE:0:12} commit ${COMMIT:0:12} sha256 ${SHA256:0:16} run ${RUN_ID}" \
  ${DRY_RUN:+--dry-run}

CURRENT="$(W deployments status --config "$CONFIG" --json 2>/dev/null \
  | jq -r 'select((.versions | length) == 1) | .versions[0] | (.version_id // .versionId // .id // empty)' 2>/dev/null || true)"
if [ "$ENV_NAME" != production ] && [ -z "${DRY_RUN:-}" ]; then
  [[ "$CURRENT" =~ ^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$ && "$CURRENT" != "$PREVIOUS" ]] || exit 1
  node scripts/ci/probe-bindings.mjs "$ENV_NAME"
fi
echo "New $WORKER version: ${CURRENT:-unknown}"
echo "version=${CURRENT}" >> "${GITHUB_OUTPUT:-/dev/null}"
