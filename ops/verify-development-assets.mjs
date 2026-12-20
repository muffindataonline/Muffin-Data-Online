import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await readFile('ops/development-inactive-upload.json', 'utf8'));
const inventory = await readFile(manifest.assets.path);
assert.equal(digest(inventory), manifest.assets.sha256);
const expected = JSON.parse(inventory);
const actual = [];
async function visit(path) {
  for (const item of await readdir(path, {withFileTypes: true})) {
    const child = join(path, item.name);
    if (item.isDirectory()) await visit(child);
    else {
      assert.ok(item.isFile(), 'Asset must be a regular file');
      const bytes = await readFile(child);
      actual.push({path: child.replaceAll('\\', '/'), size: bytes.length, sha256: digest(bytes)});
    }
  }
}
await visit('dist');
actual.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
assert.equal(actual.length, manifest.assets.count);
assert.deepEqual(actual, expected);
assert.equal(digest(await readFile('dist/_headers')), manifest.cloudflareAssets.headersSha256);
const cloud = JSON.parse(await readFile(manifest.cloudflareAssets.path, 'utf8'));
const ordinary = actual.filter(a => a.path !== 'dist/_headers');
assert.equal(Object.keys(cloud).length, manifest.cloudflareAssets.count);
assert.equal(ordinary.length, manifest.cloudflareAssets.count);
for (const a of ordinary) {
  const item = cloud[a.path.slice('dist'.length)];
  assert.match(item?.hash ?? '', /^[0-9a-f]{32}$/);
  assert.equal(item.size, a.size);
}
console.log('Verified ' + actual.length + ' assets');
