#!/usr/bin/env node
import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseApprovers(value = '') {
  return new Set(value.split(',').map((login) => login.trim().toLowerCase()).filter(Boolean));
}

export function findCurrentApprover({ approvers, pullRequest, reviews }) {
  const allowed = approvers instanceof Set ? approvers : parseApprovers(approvers);
  const author = pullRequest?.user?.login?.toLowerCase();
  const headSha = pullRequest?.head?.sha;
  if (!author || !headSha) return null;

  const latestByReviewer = new Map();
  for (const review of reviews) {
    const login = review.user?.login?.toLowerCase();
    if (!login) continue;

    const submittedAt = Date.parse(review.submitted_at ?? '');
    const previous = latestByReviewer.get(login);
    if (!previous || submittedAt >= previous.submittedAt) {
      latestByReviewer.set(login, { review, submittedAt });
    }
  }

  for (const [login, { review }] of latestByReviewer) {
    if (
      allowed.has(login) &&
      login !== author &&
      review.state === 'APPROVED' &&
      review.commit_id === headSha
    ) {
      return login;
    }
  }
  return null;
}

function ghJson(args) {
  return JSON.parse(execFileSync('gh', ['api', ...args], { encoding: 'utf8' }));
}

function ghPages(path) {
  const pages = ghJson(['--paginate', '--slurp', path]);
  return Array.isArray(pages) ? pages.flat() : pages;
}

function fail(message) {
  console.error(`::error::${message}`);
  process.exitCode = 1;
}

function saveOutputs(values) {
  if (!process.env.GITHUB_OUTPUT) return;
  appendFileSync(process.env.GITHUB_OUTPUT, `${Object.entries(values).map(([key, value]) => `${key}=${value}`).join('\n')}\n`);
}

async function main() {
  const source = process.argv[2];
  const repo = process.env.GITHUB_REPOSITORY;
  const event = process.env.GITHUB_EVENT_NAME;
  const actor = process.env.GITHUB_ACTOR;
  const approvers = parseApprovers(process.env.APPROVERS);

  if (!source || !repo || !event || !actor) {
    fail('Missing source branch or GitHub event context.');
    return;
  }
  if (approvers.size === 0) {
    fail('No approvers configured. Set the repository variable used by this workflow.');
    return;
  }

  if (event === 'workflow_dispatch') {
    if (!approvers.has(actor.toLowerCase())) {
      fail(`${actor} is not a configured approver and cannot start this deployment manually.`);
      return;
    }
    console.log(`✓ manual run started by approver ${actor}`);
    return;
  }

  let number;
  if (event === 'pull_request') {
    number = process.env.PR_NUMBER;
    if (!number || !process.env.EXPECTED_HEAD_SHA) {
      fail('Pull request number or expected head SHA is missing.');
      return;
    }
  } else if (event === 'push') {
    const sha = process.env.GITHUB_SHA;
    if (!sha) {
      fail('Push event commit SHA is missing.');
      return;
    }
    const target = source === 'develop' ? 'staging' : source === 'staging' ? 'main' : '';
    const prs = ghPages(`repos/${repo}/commits/${sha}/pulls`);
    const match = prs.find((pr) =>
      pr.merged_at &&
      pr.head?.ref === source &&
      pr.base?.ref === target &&
      pr.head?.repo?.full_name === repo
    );
    if (!match) {
      fail(`Commit ${sha.slice(0, 12)} was not merged through a pull request from '${source}'. Direct pushes are not deployed.`);
      return;
    }
    number = match.number;
  } else {
    fail(`Unsupported event '${event}'.`);
    return;
  }

  const pullRequest = ghJson([`repos/${repo}/pulls/${number}`]);
  const expectedBase = process.env.EXPECTED_BASE_REF;
  if (
    pullRequest.head?.ref !== source ||
    pullRequest.head?.repo?.full_name !== repo ||
    (expectedBase && pullRequest.base?.ref !== expectedBase) ||
    (event === 'pull_request' && pullRequest.merged_at) ||
    (event === 'push' && !pullRequest.merged_at)
  ) {
    fail(`PR #${number} does not match the expected ${source} promotion.`);
    return;
  }
  if (event === 'pull_request' && pullRequest.head.sha !== process.env.EXPECTED_HEAD_SHA) {
    fail(`PR #${number} changed while its approval check was running. Re-run the check on the latest head.`);
    return;
  }

  const reviews = ghPages(`repos/${repo}/pulls/${number}/reviews`);
  const approver = findCurrentApprover({ approvers, pullRequest, reviews });
  if (!approver) {
    fail(`PR #${number} has no current, independent approval from a configured approver (${[...approvers].join(', ')}). The approval must be active on head ${pullRequest.head.sha}. A merge actor does not substitute for an approval.`);
    return;
  }

  console.log(`✓ PR #${number} from ${source} has a current independent approval from ${approver}`);
  saveOutputs({ approved_by: approver, pr: number });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(`::error::Approval check failed: ${error.message}`);
    process.exitCode = 1;
  });
}
