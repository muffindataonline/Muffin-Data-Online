#!/usr/bin/env bash
# Smoke-tests a deployed environment and confirms it serves the expected release.
# Read-only in production: it never submits a form there.
# Usage: scripts/ci/smoke-test.sh <development|staging|production> <expected tree sha>
# Optional: CF_ACCESS_CLIENT_ID / CF_ACCESS_CLIENT_SECRET if dev/staging sit behind Cloudflare Access.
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
if [ -n "${CF_ACCESS_CLIENT_ID:-}" ] && [ "$ENV_NAME" != production ]; then
  H+=(-H "CF-Access-Client-Id: $CF_ACCESS_CLIENT_ID" -H "CF-Access-Client-Secret: $CF_ACCESS_CLIENT_SECRET")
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
else
  grep -qi '^x-robots-tag: noindex' <<<"$HEADERS" || fail "missing X-Robots-Tag: noindex"
  grep -q '^Disallow: /$' <<<"$ROBOTS" || fail "robots.txt must disallow all crawling"
  grep -qi "^x-muffindata-env: $ENV_NAME" <<<"$HEADERS" || fail "wrong environment header"
  grep -qi '^location: https://www.muffindata.online' <<<"$HEADERS" && fail "redirects to production"
  # Safe here: stored in this environment's own database, never emailed.
  smoke_id="${GITHUB_RUN_ID:-$(date +%s)}-${GITHUB_RUN_ATTEMPT:-$RANDOM}"
  [[ "$smoke_id" =~ ^[0-9]+-[0-9]+$ ]] || fail "invalid synthetic smoke run identity"
  smoke_payload="$(jq -cn --arg email "ci-smoke-$smoke_id@example.com" \
    '{fullName:"CI smoke test",email:$email,topic:"Data partnership",message:"Automated pipeline smoke test. Please ignore.",consent:true}')"
  out="$(curl -sS --max-time 20 "${H[@]}" -H "Origin: $BASE" -H "Content-Type: application/json" \
    -d "$smoke_payload" "$BASE/api/submissions/contact")"
  [ "$(jq -r .ok <<<"$out")" = true ] || fail "test submission failed (is the D1 database migrated?): $out"
  [ "$(jq -r .emailed <<<"$out")" = false ] || fail "test environment sent an email: $out"
  echo "✓ noindex, robots, no production redirect, form stored without email"
fi
echo "✓ smoke tests passed for $BASE"
