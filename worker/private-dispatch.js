import { WorkerEntrypoint } from 'cloudflare:workers';
import { dispatchOutreach } from './internal-routes.js';
import { runApprovedDispatch } from './private-dispatch-queue.js';

export class PrivateDispatch extends WorkerEntrypoint {
  async run(key) {
    return runApprovedDispatch(this.env, key, dispatchOutreach);
  }
}
