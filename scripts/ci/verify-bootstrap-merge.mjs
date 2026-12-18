import { execFileSync } from 'node:child_process';

const [base, head, merge = 'HEAD'] = process.argv.slice(2);
const sha = value => /^[0-9a-f]{40}$/.test(value ?? '');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function requireMatch(ok) {
  if (!ok) throw new Error('Unexpected bootstrap merge revision');
}

function commit(ref) {
  requireMatch(git('cat-file', '-t', ref) === 'commit');
  const headers = git('cat-file', '-p', ref).split('\n\n', 1)[0];
  return {
    tree: headers.match(/^tree ([0-9a-f]{40})$/m)?.[1],
    parents: [...headers.matchAll(/^parent ([0-9a-f]{40})$/gm)].map(match => match[1]),
  };
}

try {
  requireMatch(sha(base) && sha(head) && (merge === 'HEAD' || sha(merge)));
  const declaredBase = commit(base);
  commit(head);
  const { parents } = commit(merge);
  requireMatch(parents.length === 2 && parents[1] === head);

  if (parents[0] !== base) {
    const wrapper = commit(parents[0]);
    requireMatch(wrapper.parents.length === 2 && wrapper.parents[1] === base &&
      wrapper.parents[0] !== base && sha(declaredBase.tree) && wrapper.tree === declaredBase.tree);
    git('merge-base', '--is-ancestor', wrapper.parents[0], base);
  }
} catch {
  console.error('Bootstrap merge validation failed for the declared base and head.');
  process.exitCode = 1;
}
