import { WorkerEntrypoint } from 'cloudflare:workers';
import { authorized } from './private-dispatch-queue.js';
import { runReply, authorizePost } from './controlled-reply.js';

const clock = () => new Date().toISOString();

export class PrivateDispatch extends WorkerEntrypoint {
  async run(key) {
    if (!authorized(key, this.env.PRIVATE_DISPATCH_KEY)) return 'unauthorized';
    return runReply(this.env, clock);
  }

  async authorizeReply(key, message) {
    return authorizePost(this.env, key, message, clock);
  }
}
