// Runtime configuration, read from the Worker's bindings (see cloudflare.config.ts).
import { env as workerEnv } from "cloudflare:workers";

export interface AppEnv {
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  DB_URL?: string;
  DB_TOKEN?: string;
  OAUTH_PROVIDER_ID?: string;
  OAUTH_PROVIDER_NAME?: string;
  OAUTH_DISCOVERY_URL?: string;
  OAUTH_CLIENT_ID?: string;
  OAUTH_CLIENT_SECRET?: string;
}

export const env = workerEnv as AppEnv;
