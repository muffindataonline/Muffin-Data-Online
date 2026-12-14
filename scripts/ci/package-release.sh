#!/usr/bin/env bash
# Packages ONE release after `npm run build`: dist/ + the bundled Worker, plus checksum and manifest.
# The same tarball is later deployed to development, staging and production without rebuilding.
# Usage (CI): TREE=<git tree sha> COMMIT=<sha> REF=<branch> RUN_ID=<id> RUN_URL=<url> scripts/ci/package-release.sh
set -euo pipefail

: "${TREE:?}" "${COMMIT:?}" "${REF:?}" "${RUN_ID:?}" "${RUN_URL:?}"
OUT=.release/out
rm -rf .release && mkdir -p "$OUT"

# 1. Release identity, served by every environment at /release.json (used by smoke tests and rollback checks).
BUILT_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
WRANGLER_VERSION="$(npx --no-install wrangler --version 2>/dev/null | tail -n1)"
jq -n --arg tree "$TREE" --arg commit "$COMMIT" --arg ref "$REF" --arg run_id "$RUN_ID" --arg run_url "$RUN_URL" \
      --arg built_at "$BUILT_AT" --arg node "$(node -v)" --arg wrangler "$WRANGLER_VERSION" \
  '{app:"muffin-data", tree:$tree, commit:$commit, ref:$ref, build_run_id:$run_id, build_run_url:$run_url, built_at:$built_at, node:$node, wrangler:$wrangler}' \
  > dist/release.json

# 2. Bundle the Worker once. The bundle does not depend on which wrangler config is used (vars and
#    bindings are attached at upload time), so production's config is used for bundling.
npx --no-install wrangler deploy --dry-run --outdir .release/worker --config wrangler.jsonc
# Keep the release artifact entrypoint stable when the source entrypoint changes.
mv .release/worker/production.js .release/worker/index.js
npx --no-install wrangler deploy --dry-run --outdir .release/scheduler --config wrangler.outreach-scheduler.jsonc --env staging
npx --no-install wrangler deploy --dry-run --outdir .release/transport --config wrangler.outreach-transport.jsonc --env staging

# Include the separate management bundle for review only. No routing or deployment.
npx --no-install wrangler deploy --dry-run --outdir .release/desk --config wrangler.desk.jsonc
cp desk/ledger.sql .release/desk/ledger.sql
npx --no-install wrangler deploy --dry-run --outdir .release/monitor --config wrangler.monitor.jsonc --env isolated
cp desk/monitor.sql .release/monitor/monitor.sql

# 3. Reproducible tarball (sorted, fixed mtime/owner, gzip without timestamp).
tar --sort=name --mtime='@0' --owner=0 --group=0 --numeric-owner -cf - dist .release/worker .release/scheduler .release/transport .release/desk .release/monitor \
  | gzip -n -9 > "$OUT/muffinjobs-release.tar.gz"
SHA256="$(sha256sum "$OUT/muffinjobs-release.tar.gz" | cut -d' ' -f1)"
echo "$SHA256  muffinjobs-release.tar.gz" > "$OUT/muffinjobs-release.tar.gz.sha256"

jq --arg sha256 "$SHA256" --arg bytes "$(stat -c%s "$OUT/muffinjobs-release.tar.gz")" \
   --arg worker_sha256 "$(sha256sum .release/worker/index.js | cut -d' ' -f1)" \
   --arg transport_sha256 "$(sha256sum .release/transport/outreach-transport.js | cut -d' ' -f1)" \
   --arg monitor_sha256 "$(sha256sum .release/monitor/monitor.js | cut -d' ' -f1)" \
   --arg desk_sha256 "$(sha256sum .release/desk/service.js | cut -d' ' -f1)" \
   --arg scheduler_sha256 "$(sha256sum .release/scheduler/outreach-scheduler.js | cut -d' ' -f1)" \
   '. + {sha256:$sha256, bytes:($bytes|tonumber), worker_sha256:$worker_sha256, desk_sha256:$desk_sha256, transport_sha256:$transport_sha256, monitor_sha256:$monitor_sha256, scheduler_sha256:$scheduler_sha256}' dist/release.json > "$OUT/release-manifest.json"

echo "Release packaged"
echo "  tree:    $TREE"
echo "  commit:  $COMMIT"
echo "  sha256:  $SHA256"
{
  echo "sha256=$SHA256"
} >> "${GITHUB_OUTPUT:-/dev/null}"
