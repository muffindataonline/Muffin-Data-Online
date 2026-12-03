/**
 * SEO release verification — run against the BUILT site (`npm run verify:release`).
 * Unlike the unit tests, these never skip: a missing or stale dist/ is a failure.
 */
import base from "./vite.config.js";

export default { ...base, test: { ...base.test, include: ["tests/release/**/*.release.js"] } };
