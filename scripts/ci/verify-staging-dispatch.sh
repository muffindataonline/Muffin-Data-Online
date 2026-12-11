#!/usr/bin/env bash
# Run only inside the approved staging deployment job.
set -euo pipefail
: "${CLOUDFLARE_ACCOUNT_ID:?}" "${CLOUDFLARE_API_TOKEN:?}"
site=muffin-data-staging
scheduler=muffin-data-outreach-scheduler-staging
config=wrangler.outreach-scheduler.jsonc
api="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts"
W() { npx --no-install wrangler "$@"; }
read_settings() {
  curl --fail --silent --show-error --max-time 20 -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$api/$1/$2"
}

node scripts/check-envs.mjs --env=staging
read_settings "$site" settings | jq -e '
  def hasflag($name; $value): any(.result.bindings[]; .type == "plain_text" and .name == $name and .text == $value);
  .success == true and hasflag("APP_ENV"; "staging") and hasflag("PRIVATE_DISPATCH_ENABLED"; "false")
  and hasflag("OUTREACH_SENDING_ENABLED"; "false") and hasflag("PRIVATE_DISPATCH_MODE"; "disabled")
  and all(.result.bindings[]; .name as $name | ["OUTREACH_TRANSPORT", "OUTREACH_TRANSPORT_KEY",
    "HOSTINGER_AGENTIC_MAIL_API_TOKEN", "HOSTINGER_MAILBOX_RESOURCE_ID"] | index($name) == null)
' >/dev/null
read_settings "$site" schedules | jq -e '.success and .result.schedules == []' >/dev/null

W d1 execute DB --remote --config wrangler.staging.jsonc --json \
  --command "SELECT count(*) AS matches FROM d1_migrations WHERE name = '0010_private_dispatch_approvals.sql'" \
  | jq -e 'length == 1 and .[0].success and .[0].results == [{matches:1}]' >/dev/null
W d1 execute DB --remote --config wrangler.staging.jsonc --json --command 'PRAGMA foreign_key_check' \
  | jq -e 'length == 1 and .[0].success and .[0].results == []' >/dev/null
echo 'Staging D1 migration 0010 present, foreign-key violations 0'

# Update only an existing, private staging transport with sending and reads disabled.
transport=muffin-data-outreach-transport-staging
verify_transport() {
  read_settings "$transport" settings | jq -e '
    .success and (.result.bindings | length == 3)
    and any(.result.bindings[]; .name == "OUTREACH_ADAPTER_ENV" and .text == "staging")
    and any(.result.bindings[]; .name == "OUTREACH_ADAPTER_ENABLED" and .text == "false")
    and any(.result.bindings[]; .name == "OUTREACH_ADAPTER_READ_ENABLED" and .text == "false")' >/dev/null
  read_settings "$transport" subdomain | jq -e '.success and .result.enabled == false and .result.previews_enabled == false' >/dev/null
}
verify_transport
W deploy .release/transport/outreach-transport.js --no-bundle --config wrangler.outreach-transport.jsonc --env staging
verify_transport
node --test --test-name-pattern='Manual-send race|A manual send appearing|Manual Sent five minutes|recent manual send holds' tests/hostinger-rest.mjs tests/workers-d1.mjs

W deploy .release/scheduler/outreach-scheduler.js --no-bundle --config "$config" --env staging
read_settings "$scheduler" settings | jq -e --arg site "$site" '
  .success and (.result.bindings | length == 2)
  and any(.result.bindings[]; .type == "plain_text" and .name == "PRIVATE_DISPATCH_ENABLED" and .text == "false")
  and any(.result.bindings[]; .type == "service" and .name == "GOVERNANCE_DISPATCH" and .service == $site and .entrypoint == "PrivateDispatch")
' >/dev/null
read_settings "$scheduler" schedules | jq -e '.success and .result.schedules == []' >/dev/null
read_settings "$scheduler" subdomain | jq -e '.success and .result.enabled == false and .result.previews_enabled == false' >/dev/null
VERSION="$(W deployments status --config "$config" --env staging --json | jq -er '.versions[0] | .version_id // .versionId // .id')"

for path in /internal/workflow/outreach/reserve /internal/workflow/outreach/dispatch /internal/workflow/mail/reply/dispatch; do
  code="$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' -X POST -H 'Authorization: Bearer staging-invalid' "https://staging.muffindata.online$path")"
  [ "$code" = 404 ] || { echo "::error::Staging dispatch route expected HTTP 404, received $code"; exit 1; }
done
echo "Disabled staging scheduler version $VERSION, zero cron schedules, no provider bindings, dispatch probes HTTP 404"
echo "version=$VERSION" >> "${GITHUB_OUTPUT:-/dev/null}"
node --test tests/founder-operations.mjs
