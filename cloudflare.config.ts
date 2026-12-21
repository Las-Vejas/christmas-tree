import { bindings, defineConfig } from "cf/config";

// Secret values live outside this file:
// - Local dev (astro dev): .dev.vars (gitignored).
// - Production: Worker settings in the Cloudflare dashboard, or `npx cf deploy --secrets-file`.
export default defineConfig({
  worker: {
    name: "christmas-tree",
    compatibilityDate: "2026-12-21",
    env: {
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      DB_URL: bindings.secret(),
      DB_TOKEN: bindings.secret(),
      OAUTH_PROVIDER_ID: bindings.secret(),
      OAUTH_PROVIDER_NAME: bindings.secret(),
      OAUTH_DISCOVERY_URL: bindings.secret(),
      OAUTH_CLIENT_ID: bindings.secret(),
      OAUTH_CLIENT_SECRET: bindings.secret(),
    },
  },
});
