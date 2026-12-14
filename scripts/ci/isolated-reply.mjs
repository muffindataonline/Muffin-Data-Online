import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Miniflare, convertV4MiniflareOptions } = createRequire(require.resolve('wrangler'))('miniflare');
const key = 'ab'.repeat(32);
let outbound = 0;
const local = { modules: true, compatibilityDate: '2025-09-01', compatibilityFlags: ['nodejs_compat'],
  outboundService() { outbound++; return new Response(null, {status: 503}); } };
const script = path => readFile('.release/' + path, 'utf8');
const runtime = new Miniflare(convertV4MiniflareOptions({workers:[
  { ...local, name:'probe', serviceBindings:{ RPC:{name:'site',entrypoint:'PrivateDispatch'} },
    bindings:{ KEY:key }, script:`export default { async fetch(req, env) {
      return Response.json([await env.RPC.run('wrong'),await env.RPC.run(env.KEY),
        await env.RPC.authorizeReply('wrong',{}),await env.RPC.checkReadiness(env.KEY),
        await env.RPC.assessInbound(env.KEY,{}),await env.RPC.deskReport(env.KEY)]);
    }}` },
  { ...local, name:'desk', compatibilityDate:'2026-06-01', script:await script('desk/service.js'),
    bindings:{DESK_ENABLED:'false', MANAGEMENT_ENABLED:'false'} },
  { ...local, name:'monitor', compatibilityDate:'2026-06-01', script:await script('monitor/monitor.js'),
    bindings:{MONITOR_ENABLED:'false'} },
  { ...local, name:'site', script:await script('worker/index.js'), d1Databases:['DB'],
    bindings:{APP_ENV:'staging', PRIVATE_DISPATCH_ENABLED:'false', PRIVATE_DISPATCH_MODE:'disabled', PRIVATE_DISPATCH_KEY:key} },
  { ...local, name:'scheduler', script:await script('scheduler/outreach-scheduler.js'),
    bindings:{PRIVATE_DISPATCH_ENABLED:'false'} },
  { ...local, name:'adapter', script:await script('transport/outreach-transport.js'),
    bindings:{OUTREACH_ADAPTER_ENV:'staging',OUTREACH_ADAPTER_ENABLED:'false'} }
]}));
try {
  const result = await runtime.dispatchFetch('https://probe.example.test/');
  assert.deepEqual(await result.json(),['unauthorized','disabled',false,{scheduler:'authenticated',hubspot:'nonproduction'},'unauthorized',null]);
  const scheduler = await runtime.getWorker('scheduler');
  const adapter = await runtime.getWorker('adapter');
  assert.equal((await scheduler.fetch('https://scheduler.example.test/')).status,404);
  for (const path of ['/send','/send-window']) {
    assert.equal((await adapter.fetch('https://outreach-transport.internal'+path,{method:'POST'})).status,404);
  }
  const desk=await runtime.getWorker('desk'), monitor=await runtime.getWorker('monitor');
  assert.equal((await desk.fetch('https://desk.example.test/mcp',{method:'POST'})).status,403);
  assert.equal((await monitor.fetch('https://monitor.example.test/')).status,404);
  await monitor.scheduled({cron:'*/15 * * * *',scheduledTime:1800000000000});
  assert.equal(outbound,0);
  console.log('Isolated package passed: RPC authorization, disabled send, readiness isolation, no egress.');
} finally { await runtime.dispose(); }
