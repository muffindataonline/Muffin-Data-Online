import { WorkerEntrypoint } from 'cloudflare:workers';
import { dispatchOutreach } from './internal-routes.js';
import { authorized, runApprovedDispatch } from './private-dispatch-queue.js';
import { verifyHubSpotPortal } from './hostinger-intake.js';

export class PrivateDispatch extends WorkerEntrypoint {
  async checkReadiness(key) {
    if (!authorized(key, this.env.PRIVATE_DISPATCH_KEY)) return { scheduler: 'unauthorized' };
    if (this.env.APP_ENV !== 'production') return { scheduler: 'authenticated', hubspot: 'nonproduction' };
    return { scheduler: 'authenticated', hubspot: await verifyHubSpotPortal(this.env.HUBSPOT_INBOX_READ_TOKEN) };
  }

  async run(key) {
    return runApprovedDispatch(this.env, key, dispatchOutreach);
  }
}
