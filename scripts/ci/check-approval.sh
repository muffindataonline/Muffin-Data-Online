#!/usr/bin/env bash
# Approval gate that works on every GitHub plan (environment "required reviewers" need GitHub Enterprise
# for private repositories). The deploy only proceeds when:
#   push:              the commit came from a merged pull request from <source-branch>, and a listed
#                      approver either approved that pull request or merged it;
#   workflow_dispatch: the person who started the run is a listed approver.
# Usage: APPROVERS="login1,login2" GH_TOKEN=… scripts/ci/check-approval.sh <source-branch>
set -euo pipefail

SOURCE="${1:?source branch}"
REPO="${GITHUB_REPOSITORY:?}"; SHA="${GITHUB_SHA:?}"; EVENT="${GITHUB_EVENT_NAME:?}"; ACTOR="${GITHUB_ACTOR:?}"
if [ -z "${APPROVERS:-}" ]; then
  echo "::error::No approvers configured. Add the repository variable (Settings → Secrets and variables → Actions → Variables) named in this workflow, e.g. PRODUCTION_APPROVERS=your-github-username."
  exit 1
fi
is_approver() { tr ',' '\n' <<<"$APPROVERS" | tr -d ' ' | grep -qixF "$1"; }

if [ "$EVENT" = workflow_dispatch ]; then
  is_approver "$ACTOR" || { echo "::error::$ACTOR is not an approver and cannot start this deployment manually."; exit 1; }
  echo "✓ manual run started by approver $ACTOR"; exit 0
fi

PR="$(gh api "repos/$REPO/commits/$SHA/pulls" --jq "[.[] | select(.merged_at != null and .head.ref == \"$SOURCE\")][0] // empty")"
[ -n "$PR" ] || { echo "::error::Commit ${SHA:0:12} was not merged through a pull request from '$SOURCE'. Direct pushes are not deployed."; exit 1; }
NUM="$(jq -r .number <<<"$PR")"
MERGED_BY="$(gh api "repos/$REPO/pulls/$NUM" --jq '.merged_by.login // empty')"
REVIEWERS="$(gh api "repos/$REPO/pulls/$NUM/reviews" --paginate --jq '.[] | select(.state == "APPROVED") | .user.login' | sort -u)"

for who in $MERGED_BY $REVIEWERS; do
  if is_approver "$who"; then
    echo "✓ PR #$NUM from $SOURCE approved/merged by approver $who"
    echo "approved_by=$who" >> "${GITHUB_OUTPUT:-/dev/null}"
    echo "pr=$NUM" >> "${GITHUB_OUTPUT:-/dev/null}"
    exit 0
  fi
done
echo "::error::PR #$NUM has no approval from an approver ($APPROVERS). Merged by: ${MERGED_BY:-?}; approvals: ${REVIEWERS:-none}."
exit 1
