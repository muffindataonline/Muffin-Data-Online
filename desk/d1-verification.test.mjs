import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const yaml = readFileSync(new URL('../.github/workflows/d1-verification.yml', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const body = yaml.split("exec python3 -I - <<'PY'\n")[1].split('\n          PY')[0]
  .split('\n').map(line => line.slice(10)).join('\n')

test('D1 probe only runs manually on protected main without repository code', () => {
  assert.match(yaml, /\non:\n  workflow_dispatch:\npermissions: \{\}/)
  for (const guard of [
    "github.repository == 'muffindataonline/Muffin-Data-Online'",
    "github.ref == 'refs/heads/main' && github.ref_protected",
    "github.event_name == 'workflow_dispatch' && github.run_attempt == '1'",
    'environment: d1-verification', 'group: isolated-d1-write-verification',
    'cancel-in-progress: false', 'vars.D1_PROBE_APPROVED_SHA'
  ]) assert.ok(yaml.includes(guard), guard)
  assert.equal(yaml.match(/secrets\.MUFFIN_D1_MANAGEMENT_TOKEN/g)?.length, 1)
  assert.doesNotMatch(yaml, /\buses:|pull_request|checkout|workflow_call/)
})

// Run the actual inline program against an in-memory API. No inherited credentials
// or GitHub environment. Deny real sockets even if the HTTP implementation changes.
const fixture = String.raw`
import atexit, io, json, os, re, sys, time
time.sleep = lambda seconds: None
from urllib import request, error

def offline(event, args):
    if event.startswith('socket.'):
        raise RuntimeError('offline')

sys.addaudithook(offline)
case = os.environ['CASE']
calls, unsafe = [], []
base_url = 'https://api.cloudflare.com/client/v4/accounts/ae15894c15258b20de48c9e9c524f21d/d1/database'
ids = ['c4f0c33e-e842-4a70-a354-9a54c9434484', 'b334e938-bc94-4228-9bbf-c1cd6ed1a5b4',
       'ebf9714c-3ebc-4807-96fb-35c7fbf13ce7', '2807f35d-243a-4e3d-b32f-c879310dbd8b']
new_id = '11111111-2222-4333-8444-555555555555'
rows = {v: 'original-' + str(i) for i, v in enumerate(ids)}
if case == 'drift':
    rows.pop(ids[0])
atexit.register(lambda: print('TRACE', json.dumps([calls, unsafe, new_id in rows])))

def guard(ok):
    if not ok:
        unsafe.append('unexpected request')
        raise RuntimeError()

def response(result, **kwargs):
    output = io.BytesIO(json.dumps(dict(success=True, errors=[], result=result, **kwargs)).encode())
    output.status = 200
    return output

class Client:
    def open(self, req, timeout):
        guard(req.get_header('Authorization') == 'Bearer fake-secret-sentinel')
        method, url = req.get_method(), req.full_url
        data = json.loads(req.data) if req.data else {}
        if method == 'GET' and url == base_url + '?per_page=50':
            calls.append('list')
            if case == 'final-list' and 'delete' in calls:
                raise TimeoutError()
            page = [dict(uuid=k, name=v) for k, v in rows.items()]
            if case == 'stale-create' and calls.count('list') == 2:
                page = [row for row in page if row['uuid'] != new_id]
            if (case == 'count-once' and calls.count('list') == 2) or (
                    case == 'count-stuck' and 'create' in calls):
                return response(page, result_info=dict(page=1, count=len(page), total_count=len(page)-1))
            if case == 'timeout-once' and 'delete' in calls and calls[-2] == 'delete':
                raise TimeoutError('fake-secret-sentinel')
            return response(page, result_info=dict(page=1, count=len(page), total_count=len(page) + (case == 'partial')))
        if method == 'POST' and url == base_url:
            calls.append('create')
            name = data['name']
            guard(re.fullmatch(r'md-d1-probe-12345-[0-9a-f]{24}', name))
            if case == 'denied':
                raise error.HTTPError(url, 403, 'fake-secret-sentinel', {},
                    io.BytesIO(b'{"errors":[{"code":7500,"message":"fake-secret-sentinel"}]}'))
            rows[new_id] = name
            if case == 'lost':
                raise TimeoutError('fake-secret-sentinel')
            if case == 'malformed':
                return response(None)
            if case == 'protected-id':
                return response(dict(uuid=ids[0], name=name))
            if case == 'wrong-name':
                return response(dict(uuid=new_id, name='other'))
            return response(dict(uuid=new_id, name=name))
        guard(new_id in rows)
        resource = base_url + '/' + new_id
        if method == 'GET' and url == resource:
            calls.append('identity')
            if case == 'first-get' and calls.count('identity') == 1:
                raise TimeoutError()
            mismatch = (case == 'mismatch' and calls.count('identity') == 1) or (
                case == 'changed' and calls.count('identity') == 2)
            return response(dict(uuid=new_id, name='other' if mismatch else rows[new_id]))
        if method == 'DELETE' and url == resource:
            calls.append('delete')
            if case == 'failed-delete':
                raise TimeoutError()
            if case != 'leftover':
                rows.pop(new_id)
            if case == 'lost-delete':
                raise TimeoutError()
            return response(None)
        guard(method == 'POST' and url == resource + '/query')
        op = data['sql'].split()[0]
        calls.append(op)
        if op == 'CREATE':
            return response([dict(success=case != 'table')])
        if op == 'INSERT':
            self.value = data['params'][0]
            return response([dict(success=True, meta=dict(changes=int(case != 'write')))])
        guard(op == 'SELECT')
        return response([dict(success=True, results=[dict(marker='wrong' if case == 'read' else self.value)])])

request.build_opener = lambda *args: Client()
`

const receipt = 'list create identity list'
const written = receipt + ' CREATE INSERT SELECT'
const cleanup = ' list identity delete list'
for (const [scenario, sequence, remains = false] of [
  ['success', written + cleanup],
  ['unapproved', ''], ['no-token', ''], ['bad-run', ''],
  ['drift', 'list'], ['partial', 'list'], ['denied', 'list create list'],
  ...['lost', 'malformed', 'protected-id', 'wrong-name'].map(c => [c, 'list create list', true]),
  ['first-get', 'list create identity' + cleanup],
  ['mismatch', 'list create identity list', true],
  ['table', receipt + ' CREATE' + cleanup],
  ['write', receipt + ' CREATE INSERT' + cleanup],
  ['read', written + cleanup],
  ['changed', written + ' list identity list', true],
  ['failed-delete', written + cleanup, true],
  ['lost-delete', written + cleanup],
  ['leftover', written + cleanup + ' list list', true],
  ['final-list', written + cleanup + ' list list'],
  ['stale-create', receipt + ' list CREATE INSERT SELECT' + cleanup],
  ['count-once', receipt + ' list CREATE INSERT SELECT' + cleanup],
  ['timeout-once', written + cleanup + ' list'],
  ['count-stuck', 'list create identity' + ' list'.repeat(9), true]
]) {
  test('D1 isolated probe / ' + scenario, () => {
    const run = spawnSync('python3', ['-I', '-'], {
      encoding: 'utf8', timeout: 10000, input: fixture + '\n' + body + '\n',
      env: {
        PATH: process.env.PATH, CASE: scenario, TOKEN: scenario === 'no-token' ? '' : 'fake-secret-sentinel',
        APPROVED_SHA: 'a'.repeat(40), GITHUB_SHA: (scenario === 'unapproved' ? 'b' : 'a').repeat(40),
        GITHUB_RUN_ID: scenario === 'bad-run' ? '1/other' : '12345'
      }
    })
    assert.ifError(run.error)
    const log = run.stdout + run.stderr
    assert.doesNotMatch(log, /fake-secret-sentinel|Traceback/)
    const ok = ['success', 'count-once', 'stale-create', 'timeout-once'].includes(scenario)
    assert.equal(run.status, ok ? 0 : 1, log)
    assert.equal(log.includes('PASS verified write'), ok)
    const trace = run.stdout.split('TRACE ')[1]
    assert.ok(trace, log)
    assert.deepEqual(JSON.parse(trace), [sequence ? sequence.split(' ') : [], [], remains])
    if (scenario === 'count-stuck') {
      for (const stage of ['post-create inventory', 'cleanup inventory', 'final inventory']) {
        assert.ok(log.includes('CHECK ' + stage + ' 3'))
      }
      assert.match(log, /count mismatch/)
      assert.match(log, /final inventory unavailable/)
    } else if (remains) assert.match(log, /possible leftover/)
    if (scenario === 'denied') assert.match(log, /HTTP 403 provider code 7500/)
    if (scenario === 'final-list') assert.match(log, /final inventory unavailable/)
  })
}
