// Minimal typing for the Workers runtime module used in src/lib/env.ts.
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
