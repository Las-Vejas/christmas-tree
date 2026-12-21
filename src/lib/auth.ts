import "dotenv/config";
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import { LibsqlDialect } from "@libsql/kysely-libsql";

const oauthProviderId = process.env.OAUTH_PROVIDER_ID;
const oauthConfigured = Boolean(
  oauthProviderId &&
    process.env.OAUTH_DISCOVERY_URL &&
    process.env.OAUTH_CLIENT_ID &&
    process.env.OAUTH_CLIENT_SECRET,
);

/** Provider for the "Continue with …" button, or null when OAuth isn't configured. */
export const oauthProvider = oauthConfigured
  ? {
      id: oauthProviderId!,
      name: process.env.OAUTH_PROVIDER_NAME || "Hack Club",
    }
  : null;

const plugins: BetterAuthPlugin[] = [];

if (oauthConfigured) {
  plugins.push(
    genericOAuth({
      config: [
        {
          providerId: oauthProviderId!,
          name: process.env.OAUTH_PROVIDER_NAME,
          discoveryUrl: process.env.OAUTH_DISCOVERY_URL!,
          clientId: process.env.OAUTH_CLIENT_ID!,
          clientSecret: process.env.OAUTH_CLIENT_SECRET!,
          scopes: ["openid", "email", "profile"],
          pkce: true,
        },
      ],
    }),
  );
}

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: {
    dialect: new LibsqlDialect({
      url: process.env.DB_URL!,
      authToken: process.env.DB_TOKEN,
    }),
    type: "sqlite",
  },
  plugins,
});
