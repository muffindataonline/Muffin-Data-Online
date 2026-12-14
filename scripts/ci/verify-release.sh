#!/usr/bin/env bash
# Verifies a downloaded release and unpacks it into the working tree (dist/ and .release/worker/).
# Fails unless the tarball's SHA-256 matches its manifest, the manifest belongs to this git tree,
# and (when EXPECTED_SHA256 is given) the checksum recorded by the previous environment.
# Usage: TREE=<git tree sha> [EXPECTED_SHA256=<sha>] scripts/ci/verify-release.sh <artifact-dir>
set -euo pipefail

DIR="${1:?artifact directory}"
: "${TREE:?}"
TAR="$DIR/muffinjobs-release.tar.gz"
MANIFEST="$DIR/release-manifest.json"
[ -f "$TAR" ] && [ -f "$MANIFEST" ] && [ -f "$TAR.sha256" ] || { echo "::error::release files missing in $DIR"; exit 1; }

ACTUAL="$(sha256sum "$TAR" | cut -d' ' -f1)"
RECORDED="$(cut -d' ' -f1 "$TAR.sha256")"
IN_MANIFEST="$(jq -r .sha256 "$MANIFEST")"
MANIFEST_TREE="$(jq -r .tree "$MANIFEST")"

[ "$ACTUAL" = "$RECORDED" ] && [ "$ACTUAL" = "$IN_MANIFEST" ] || { echo "::error::checksum mismatch: actual $ACTUAL, .sha256 $RECORDED, manifest $IN_MANIFEST"; exit 1; }
[ "$MANIFEST_TREE" = "$TREE" ] || { echo "::error::release was built from tree $MANIFEST_TREE but this branch is at tree $TREE"; exit 1; }
if [ -n "${EXPECTED_SHA256:-}" ] && [ "$ACTUAL" != "$EXPECTED_SHA256" ]; then
  echo "::error::release checksum $ACTUAL differs from the one deployed upstream ($EXPECTED_SHA256)"; exit 1
fi

rm -rf dist .release/monitor .release/desk .release/worker .release/scheduler .release/transport
tar -xzf "$TAR"
[ "$(jq -r .tree dist/release.json)" = "$TREE" ] || { echo "::error::dist/release.json does not match tree $TREE"; exit 1; }
[ "$(sha256sum .release/worker/index.js | cut -d' ' -f1)" = "$(jq -r .worker_sha256 "$MANIFEST")" ] || { echo "::error::Worker bundle checksum mismatch"; exit 1; }
[ -f .release/monitor/monitor.sql ] && [ "$(sha256sum .release/monitor/monitor.js | cut -d' ' -f1)" = "$(jq -r .monitor_sha256 "$MANIFEST")" ] || { echo "::error::Monitor checksum mismatch"; exit 1; }
[ -f .release/desk/ledger.sql ] && [ "$(sha256sum .release/desk/service.js | cut -d' ' -f1)" = "$(jq -r .desk_sha256 "$MANIFEST")" ] || { echo "::error::Management checksum mismatch"; exit 1; }
[ "$(sha256sum .release/transport/outreach-transport.js | cut -d' ' -f1)" = "$(jq -r .transport_sha256 "$MANIFEST")" ] || { echo "::error::Transport checksum mismatch"; exit 1; }
SCHEDULER=.release/scheduler/outreach-scheduler.js
[ -f "$SCHEDULER" ] && [ "$(sha256sum "$SCHEDULER" | cut -d' ' -f1)" = "$(jq -r .scheduler_sha256 "$MANIFEST")" ] || { echo "::error::Scheduler bundle checksum mismatch"; exit 1; }

echo "✓ release verified: sha256 $ACTUAL, tree $TREE, commit $(jq -r .commit "$MANIFEST")"
echo "sha256=$ACTUAL" >> "${GITHUB_OUTPUT:-/dev/null}"
echo "commit=$(jq -r .commit "$MANIFEST")" >> "${GITHUB_OUTPUT:-/dev/null}"
