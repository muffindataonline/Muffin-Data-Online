export default {
  fetch() {
    return new Response(null, { status: 404 });
  },

  async scheduled(_controller, env) {
    if (env.PRIVATE_DISPATCH_ENABLED !== 'true' || !env.PRIVATE_DISPATCH_KEY || !env.GOVERNANCE_DISPATCH?.run) return;
    // Return no response data. A failed invocation is investigated through scheduler status and governance audit.
    try {
      const result = await env.GOVERNANCE_DISPATCH.run(env.PRIVATE_DISPATCH_KEY);
      if (result === 'unauthorized') throw new Error('unauthorized');
    } catch {
      throw new Error('Private dispatch invocation failed');
    }
  },
};
