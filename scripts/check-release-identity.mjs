import identity from "../shared/business-identity.json" with { type: "json" };

// GitHub sets GITHUB_REPOSITORY for the job. Wrangler consumes CLOUDFLARE_ACCOUNT_ID.
// Only emit the integration name, even when a supplied value is malformed.
for (const [integration, actual, expected] of [
  ["GitHub", process.env.GITHUB_REPOSITORY?.toLowerCase(), identity.repository.toLowerCase()],
  ["Cloudflare", process.env.CLOUDFLARE_ACCOUNT_ID, identity.cloudflareAccountId],
]) {
  if (actual !== expected) {
    console.error(`ACCOUNT_MISMATCH ${integration}`);
    process.exit(1);
  }
}
