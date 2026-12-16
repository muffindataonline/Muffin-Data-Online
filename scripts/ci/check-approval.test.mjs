import assert from 'node:assert/strict';
import test from 'node:test';
import { findCurrentApprover, parseApprovers } from './check-approval.mjs';

const headSha = 'current-head';
const pullRequest = {
  user: { login: 'author' },
  head: { sha: headSha },
};

function review(user, state = 'APPROVED', commitId = headSha, submittedAt = '2026-12-16T08:00:00Z') {
  return {
    user: { login: user },
    state,
    commit_id: commitId,
    submitted_at: submittedAt,
  };
}

const approvers = parseApprovers(' AnshulikaGame, reviewer-two ');

test('accepts a current approval from a configured reviewer other than the author', () => {
  assert.equal(
    findCurrentApprover({ approvers, pullRequest, reviews: [review('anshulikagame')] }),
    'anshulikagame',
  );
});

test('rejects a missing approval', () => {
  assert.equal(findCurrentApprover({ approvers, pullRequest, reviews: [] }), null);
});

test('rejects a dismissed approval', () => {
  assert.equal(
    findCurrentApprover({ approvers, pullRequest, reviews: [review('anshulikagame', 'DISMISSED')] }),
    null,
  );
});

test('rejects an approval from the pull request author', () => {
  assert.equal(
    findCurrentApprover({ approvers, pullRequest, reviews: [review('author')] }),
    null,
  );
});

test('rejects an approval on an older commit', () => {
  assert.equal(
    findCurrentApprover({ approvers, pullRequest, reviews: [review('anshulikagame', 'APPROVED', 'old-head')] }),
    null,
  );
});

test('does not count a merge actor as a substitute for an independent approval', () => {
  const mergedByApprover = { ...pullRequest, merged_by: { login: 'anshulikagame' } };
  assert.equal(findCurrentApprover({ approvers, pullRequest: mergedByApprover, reviews: [] }), null);
});

test('does not accept an unauthorized merge actor as an approval', () => {
  const mergedByUnauthorizedActor = { ...pullRequest, merged_by: { login: 'unauthorized-actor' } };
  assert.equal(findCurrentApprover({ approvers, pullRequest: mergedByUnauthorizedActor, reviews: [] }), null);
});

test('rejects an approval from a reviewer outside the configured allowlist', () => {
  assert.equal(
    findCurrentApprover({ approvers, pullRequest, reviews: [review('unauthorized-reviewer')] }),
    null,
  );
});

test('a later dismissal invalidates the same reviewer’s earlier approval', () => {
  assert.equal(
    findCurrentApprover({
      approvers,
      pullRequest,
      reviews: [
        review('anshulikagame', 'APPROVED', headSha, '2026-12-16T08:00:00Z'),
        review('anshulikagame', 'DISMISSED', headSha, '2026-12-16T08:01:00Z'),
      ],
    }),
    null,
  );
});
