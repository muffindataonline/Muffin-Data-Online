// Offline CI only. Evidence of a candidate, never an approval or a deployment marker.
import {readFileSync,appendFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const read=path=>readFileSync(path,'utf8').replace(/^\uFEFF/,'');
const desk=JSON.parse(read('wrangler.desk.jsonc')), monitor=JSON.parse(read('wrangler.monitor.jsonc'));
for(const w of [desk,monitor,monitor.env.isolated]){
  assert.equal(w.workers_dev,false);
  assert.equal(w.preview_urls,false);
  assert.ok(!w.routes?.length&&!w.route);
}
assert.deepEqual(desk.vars,{DESK_ENABLED:'false',MANAGEMENT_ENABLED:'false',BUSINESS_MANAGEMENT_ENABLED:'false'});
assert.deepEqual(monitor.triggers.crons,[]);
assert.deepEqual(monitor.env.isolated.triggers.crons,['*/15 * * * *']);
for(const file of ['wrangler.monitor.jsonc','wrangler.jsonc','wrangler.outreach-scheduler.jsonc','wrangler.outreach-transport.jsonc']){
  const switches=[...read(file).matchAll(/"(?:OUTREACH_SENDING|OUTREACH_ADAPTER|PRIVATE_DISPATCH|MONITOR)_ENABLED"\s*:\s*([^\s,}]+)/g)];
  assert.ok(switches.length&&switches.every(m=>m[1]==='"false"'),'delivery defaults must be disabled in '+file);
}
const files=git('ls-files','-z','--','desk','worker','scripts/ci','.github/workflows','wrangler*.jsonc').split('\0').filter(Boolean);
for(const path of files){
  const body=read(path);
  assert.ok(!/(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[\w]{36,}|github_pat_[\w]{40,}|Bearer [A-Za-z0-9_.-]{40,}|re_[a-zA-Z0-9_]{32,})/.test(body),'possible embedded credential in '+path);
  if(/^desk\/.*\.mjs$/.test(path)&&!path.endsWith('.test.mjs'))
    assert.ok(!/api\.resend\.com|gmail\.googleapis\.com|\/send\b|\.submitExclusive\(|\.authorizeReply\(|\.dispatchThreadReply\(/.test(body),'direct delivery operation in '+path);
}
const commit=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');
const report=['### Desk candidate checks','', 'Commit '+commit,'','Tree '+tree,'',
  'Delivery defaults disabled. Checked '+files.length+' tracked paths for credential patterns and desk code for direct delivery routes.'];
if(process.env.GITHUB_ACTIONS==='true'){
  const dir='.release/out/', m=JSON.parse(read(dir+'release-manifest.json'));
  assert.equal(commit,process.env.GITHUB_SHA);assert.equal(m.commit,commit);assert.equal(m.tree,tree);
  assert.equal(createHash('sha256').update(readFileSync(dir+'muffinjobs-release.tar.gz')).digest('hex'),m.sha256);
  for(const key of ['sha256','worker_sha256','transport_sha256','scheduler_sha256','desk_sha256','monitor_sha256']){
    assert.match(m[key],/^[0-9a-f]{64}$/);
    report.push('', key+' '+m[key]);
  }
  report.push('','Review the exact head, provider controls and rollback plan before promotion. Protected approval remains required.','');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,report.join('\n'));
}
console.log(report.join('\n'));
