#!/usr/bin/env bash
# Smoke-tests a deployed environment and confirms it serves the expected release.
# Read-only in production: it never submits a form there.
# Usage: scripts/ci/smoke-test.sh <development|staging|production> <expected tree sha>
set -euo pipefail

ENV_NAME="${1:?environment}"; TREE="${2:?expected tree}"
case "$ENV_NAME" in
  development) HOST=dev.muffindata.online ;;
  staging)     HOST=staging.muffindata.online ;;
  production)  HOST=www.muffindata.online ;;
  *) echo "::error::unknown environment $ENV_NAME"; exit 1 ;;
esac
BASE="https://$HOST"
H=(-H "User-Agent: muffin-data-ci-smoke-test")
if [ "$ENV_NAME" != production ]; then
  # Compare the upstream build identity, not a later promotion merge SHA.
  EXPECTED_RELEASE_COMMIT="$(jq -er '.commit | select(type=="string" and test("^[0-9a-f]{40}$"))' dist/release.json)"
  EXPECTED_BUILD_RUN="$(jq -er '.build_run_id | select(type=="string" and test("^[0-9]+$"))' dist/release.json)"
  export EXPECTED_RELEASE_COMMIT EXPECTED_BUILD_RUN
  exec node scripts/ci/access-probe.mjs "$ENV_NAME" "$TREE"
fi
fail() { echo "::error::[$ENV_NAME] $*"; exit 1; }
get() { curl -sS --max-time 20 "${H[@]}" "$@"; }

# 1. The expected release is live (allow a little time for the new version to reach every edge).
LIVE=""
for _ in $(seq 1 12); do
  LIVE="$(get "$BASE/release.json?ci=$(date +%s)" | jq -r .tree 2>/dev/null || true)"
  [ "$LIVE" = "$TREE" ] && break
  echo "waiting for release ${TREE:0:12} (live: ${LIVE:-none}) …"; sleep 10
done
[ "$LIVE" = "$TREE" ] || fail "$BASE/release.json serves tree '${LIVE}', expected '$TREE'"
echo "✓ $BASE serves release ${TREE:0:12}"

# 2. Key pages and the API.
for p in / /about /contact /sell-your-data /how-it-works; do
  code="$(get -o /tmp/smoke.html -w '%{http_code}' "$BASE$p")"
  [ "$code" = 200 ] || fail "$p returned HTTP $code"
  grep -q '<div id="root"' /tmp/smoke.html || fail "$p is missing the app root"
done
echo "✓ pages render"
[ "$(get "$BASE/api/health" | jq -r .ok)" = true ] || fail "/api/health did not answer ok"
[ "$(get -o /dev/null -w '%{http_code}' "$BASE/this-page-does-not-exist")" = 404 ] || fail "unknown pages must return 404"
echo "✓ API health and 404 handling"

HEADERS="$(get -D - -o /dev/null "$BASE/")"
ROBOTS="$(get "$BASE/robots.txt")"
if [ "$ENV_NAME" = production ]; then
  grep -qi '^x-robots-tag:' <<<"$HEADERS" && fail "production must not send X-Robots-Tag"
  grep -q 'Sitemap: https://www.muffindata.online/sitemap.xml' <<<"$ROBOTS" || fail "production robots.txt changed"
  for u in http://muffindata.online/about https://muffindata.online/about http://www.muffindata.online/about https://www.muffindata.online/about/; do
    loc="$(curl -sS --max-time 20 -o /dev/null -w '%{http_code} %{redirect_url}' "$u")"
    [ "$loc" = "301 https://www.muffindata.online/about" ] || fail "$u should 301 to https://www.muffindata.online/about (got: $loc)"
  done
  echo "✓ canonical redirects, robots.txt and indexing intact"
fi
echo "✓ smoke tests passed for $BASE"
