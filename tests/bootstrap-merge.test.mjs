import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';

const cwd = mkdtempSync(join(tmpdir(), 'bootstrap-merge-'));
after(() => rmSync(cwd, { recursive: true, force: true }));

const git = (...args) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', ...args], {
  cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
}).trim();
git('init', '-q');
const empty = git('write-tree');
writeFileSync(join(cwd, 'fixture.txt'), 'synthetic content\n');
git('add', 'fixture.txt');
const populated = git('write-tree');
const make = (label, tree, ...parents) => git('commit-tree', tree, '-m', label, ...parents.flatMap(parent => ['-p', parent]));
const root = make('root', empty);
const base = make('base', populated, root);
const head = make('head', populated, base);
const unrelated = make('unrelated', populated);
const wrapper = make('stacked wrapper', populated, root, base);
const script = fileURLToPath(new URL('../scripts/ci/verify-bootstrap-merge.mjs', import.meta.url));

test('PR #77 listens on the stack trunk and keeps the exact PR identity guard', () => {
  const yaml = readFileSync(new URL('../.github/workflows/bootstrap-audience-review.yml', import.meta.url), 'utf8');
  assert.match(yaml, /^on:\s*\n  pull_request:\s*\n    branches: \[codex\/phase4-probe-enforcement\]\s*$/m);
  assert.match(yaml, /github\.event\.pull_request\.number == 77 &&\s+github\.event\.pull_request\.head\.repo\.full_name == github\.repository &&\s+github\.head_ref == 'codex\/dev-bootstrap-audience'/);
});

const cases = [
  ['accepts exact direct parents', true, [base, head]],
  ['accepts a stacked wrapper with the base tree and ancestor', true, [wrapper, head]],
  ['rejects a mismatched head despite identical trees', false, [base, unrelated]],
  ['rejects a same-tree parent without a wrapper merge', false, [unrelated, head]],
  ['rejects reversed wrapper parents', false, [make('reversed', populated, base, root), head]],
  ['rejects an unrelated wrapper first parent even with the exact base tree', false, [make('unrelated wrapper', populated, unrelated, base), head]],
  ['rejects a wrapper whose tree differs from the base', false, [make('modified wrapper', empty, root, base), head]],
  ['rejects a wrapper whose second parent is a same-tree substitute', false, [make('wrong base', populated, root, unrelated), head]],
  ['rejects more than two outer parents', false, [base, head, unrelated]],
  ['rejects more than two wrapper parents', false, [make('octopus wrapper', populated, root, base, unrelated), head]],
];

for (const [label, expected, parents] of cases) {
  test(label, () => {
    const candidate = make(label, populated, ...parents);
    const result = spawnSync(process.execPath, [script, base, head, candidate], { cwd, encoding: 'utf8' });
    assert.equal(result.status, expected ? 0 : 1, result.stderr);
  });
}
