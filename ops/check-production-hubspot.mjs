import { fileURLToPath } from 'node:url';
import { getPlatformProxy } from 'wrangler';

const configPath = fileURLToPath(new URL('./wrangler.hubspot-readiness.jsonc', import.meta.url));
let proxy;
try {
  proxy = await getPlatformProxy({ configPath, remoteBindings: true, persist: false });
  const result = await proxy.env.SCHEDULER_READINESS.check();
  const status = result?.scheduler === 'authenticated'
    ? result.hubspot === 'portal_verified' ? 'VERIFIED_248210928'
      : result.hubspot === 'ACCOUNT_MISMATCH' ? 'ACCOUNT_MISMATCH' : 'UNVERIFIED'
    : 'UNVERIFIED';
  console.log(status);
  if (status !== 'VERIFIED_248210928') process.exitCode = 1;
} catch {
  console.error('UNVERIFIED: private readiness invocation failed.');
  process.exitCode = 1;
} finally {
  await proxy?.dispose();
}
