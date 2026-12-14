import {assessInbound,deskReport} from './inbound-assessment.js';
import { WorkerEntrypoint } from 'cloudflare:workers';
import { runReply, authorizePost } from './controlled-reply.js';
import { authorized } from './private-dispatch-queue.js';
import { verifyHubSpotPortal } from './hostinger-intake.js';

export class PrivateDispatch extends WorkerEntrypoint {
  async deskReport(key) {
    return deskReport(this.env,key);
  }

  async assessInbound(key, input) {
    return assessInbound(this.env, key, input, new Date().toISOString());
  }

  async checkReadiness(key) {
    if (!authorized(key, this.env.PRIVATE_DISPATCH_KEY)) return { scheduler: 'unauthorized' };
    if (this.env.APP_ENV !== 'production') return { scheduler: 'authenticated', hubspot: 'nonproduction' };
    return { scheduler: 'authenticated', hubspot: await verifyHubSpotPortal(this.env.HUBSPOT_INBOX_READ_TOKEN) };
  }

  async run(key) {
    if (!authorized(key, this.env.PRIVATE_DISPATCH_KEY)) return 'unauthorized';
    return runReply(this.env, () => new Date().toISOString());
  }

  async authorizeReply(key, message) {
    return authorizePost(this.env, key, message, () => new Date().toISOString());
  }
}
