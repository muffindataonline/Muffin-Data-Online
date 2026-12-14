// Protected runner only. Read metadata and render a disabled config. No deploy or migrations.
const account = 'ae15894c15258b20de48c9e9c524f21d';
const reserved = new Set([
  'c4f0c33e-e842-4a70-a354-9a54c9434484',
  'ebf9714c-3ebc-4807-96fb-35c7fbf13ce7',
  '2807f35d-243a-4e3d-b32f-c879310dbd8b',
  'b334e938-bc94-4228-9bbf-c1cd6ed1a5b4'
]);
const ledger = 'muffin-data-desk-audit-isolated';
export async function stagingConfig(env, request = fetch) {
  const id = env.DESK_STAGING_DB_ID;
  const deny = () => { throw new Error('Unverified staging ledger'); };
  if (env.CLOUDFLARE_ACCOUNT_ID !== account || !env.CLOUDFLARE_API_TOKEN ||
      typeof id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
      reserved.has(id)) deny();
  const url = 'https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'+id;
  async function read(path,sql) {
    try {
      const r = await request(url+path, {
        method:sql?'POST':'GET', redirect:'error', signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},
        ...(sql?{body:JSON.stringify({sql})}:{})
      });
      if (!r.ok) deny();
      const data = await r.json();
      if (data.success !== true) deny();
      return data.result;
    } catch { deny(); }
  }
  const meta = await read('');
  if (meta?.uuid !== id || meta.name !== ledger) deny();
  const result = await read('/query',"SELECT name FROM sqlite_master WHERE type IN ('table','view') ORDER BY name");
  const rows = result?.[0]?.results;
  if (!Array.isArray(rows) || result[0].success !== true) deny();
  const names = rows.map(r=>r.name).filter(n=>!['_cf_KV','d1_migrations','sqlite_sequence'].includes(n));
  if (names.join('|') !== 'desk_event|desk_operation|desk_review_hold') deny();
  return {
    name:'muffin-data-desk-management-staging', account_id:account,
    main:'desk/service.mjs', compatibility_date:'2026-06-01', compatibility_flags:['nodejs_compat'],
    workers_dev:false, preview_urls:false, routes:[], triggers:{crons:[]},
    vars:{DESK_ENABLED:'false', MANAGEMENT_ENABLED:'false', BUSINESS_MANAGEMENT_ENABLED:'false'},
    d1_databases:[{binding:'DESK_DB',database_name:ledger,database_id:id}]
  };
}
