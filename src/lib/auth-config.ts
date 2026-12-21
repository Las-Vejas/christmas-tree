// Builds the better-auth instance from plain values, so the Worker (src/lib/auth.ts)
// and Node scripts (scripts/auth.cli.ts) share one configuration.
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import { LibsqlDialect } from "@libsql/kysely-libsql";
import type { Client } from "@libsql/client";
import type { AppEnv } from "./env";
import { fetchSlackDisplayName, isSlackId } from "./slack";

interface OidcDiscovery {
  userinfo_endpoint?: string;
}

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
            scopes: ["openid", "email", "profile", "slack_id"],
            pkce: true,
            // Hack Club Auth puts slack_id in userinfo, so read that rather than the id_token.
            async getUserInfo(tokens) {
              if (!tokens.accessToken) return null;
              const discovery = (await (await fetch(env.OAUTH_DISCOVERY_URL!)).json()) as OidcDiscovery;
              if (!discovery.userinfo_endpoint) return null;
              const res = await fetch(discovery.userinfo_endpoint, {
                headers: { authorization: `Bearer ${tokens.accessToken}` },
              });
              if (!res.ok) return null;
              const info = (await res.json()) as Record<string, unknown>;
              return {
                ...info,
                id: String(info.sub),
                email: String(info.email),
                emailVerified: info.email_verified === true,
                name: String(info.name ?? ""),
                image: typeof info.picture === "string" ? info.picture : undefined,
              };
            },
            // Runs on every login (overrideUserInfo), so Slack name changes get picked up.
            async mapProfileToUser(profile) {
              const slackId = isSlackId(profile.slack_id) ? profile.slack_id : null;
              const slackName = slackId ? await fetchSlackDisplayName(slackId) : null;
              return slackName ? { slackId, slackName } : { slackId };
            },
            overrideUserInfo: true,
          },
        ],
      }),
    );
  }

  const auth = betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: { dialect: new LibsqlDialect({ client }), type: "sqlite" },
    user: {
      additionalFields: {
        // Filled from the OAuth profile on login. Shown on the tree instead of the name.
        slackId: { type: "string", required: false },
        slackName: { type: "string", required: false },
      },
    },
    // The app never edits users directly. Closing this endpoint stops anyone from
    // setting their own slackName (fields from the OAuth profile must allow input).
    disabledPaths: ["/update-user"],
    plugins,
  });

  return { auth, oauthProvider };
}
