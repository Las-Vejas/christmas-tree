// Builds the better-auth instance from plain values, so the Worker (src/lib/auth.ts)
// and Node scripts (scripts/auth.cli.ts) share one configuration.
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import { LibsqlDialect } from "@libsql/kysely-libsql";
import type { Client } from "@libsql/client";
import type { AppEnv } from "./env";

export function createAuth(env: AppEnv, client: Client) {
  const oauthConfigured = Boolean(
    env.OAUTH_PROVIDER_ID && env.OAUTH_DISCOVERY_URL && env.OAUTH_CLIENT_ID && env.OAUTH_CLIENT_SECRET,
  );

  /** Provider for the "Continue with …" button, or null when OAuth isn't configured. */
  const oauthProvider = oauthConfigured
    ? { id: env.OAUTH_PROVIDER_ID!, name: env.OAUTH_PROVIDER_NAME || "Hack Club" }
    : null;

  const plugins: BetterAuthPlugin[] = [];
  if (oauthConfigured) {
    plugins.push(
      genericOAuth({
        config: [
          {
            providerId: env.OAUTH_PROVIDER_ID!,
            name: env.OAUTH_PROVIDER_NAME,
            discoveryUrl: env.OAUTH_DISCOVERY_URL!,
            clientId: env.OAUTH_CLIENT_ID!,
            clientSecret: env.OAUTH_CLIENT_SECRET!,
            scopes: ["openid", "email", "profile"],
            pkce: true,
          },
        ],
      }),
    );
  }

  const auth = betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: { dialect: new LibsqlDialect({ client }), type: "sqlite" },
    plugins,
  });

  return { auth, oauthProvider };
}
