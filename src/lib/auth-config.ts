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
            scopes: ["openid", "slack_id"],
            pkce: true,
            async getUserInfo(tokens) {
              if (!tokens.accessToken) return null;
              const discovery = (await (await fetch(env.OAUTH_DISCOVERY_URL!)).json()) as OidcDiscovery;
              if (!discovery.userinfo_endpoint) return null;
              const res = await fetch(discovery.userinfo_endpoint, {
                headers: { authorization: `Bearer ${tokens.accessToken}` },
              });
              if (!res.ok) return null;
              const info = (await res.json()) as Record<string, unknown>;
              if (typeof info.sub !== "string" || !info.sub) return null;
              return {
                ...info,
                id: info.sub,
                email: `${info.sub.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase()}@hackclub.invalid`,
                emailVerified: false,
                name: "friend",
              };
            },
            // Runs on every login (overrideUserInfo), so Slack name changes get picked up.
            async mapProfileToUser(profile) {
              const slackId = isSlackId(profile.slack_id) ? profile.slack_id : null;
              const slackName = slackId ? await fetchSlackDisplayName(slackId) : null;
              return slackName ? { slackId, slackName, name: slackName } : { slackId };
            },
            overrideUserInfo: true,
          },
        ],
      }),
    );
  }

  // BETTER_AUTH_URL can list several sites, comma-separated (e.g. the workers.dev URL and a
  // custom domain). Logins work on each, and anything else is refused as "Invalid origin".
  const siteURLs = (env.BETTER_AUTH_URL ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url) => new URL(url));

  const auth = betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL:
      siteURLs.length > 1
        ? {
            allowedHosts: siteURLs.map((url) => url.host),
            fallback: siteURLs[0].origin,
            protocol: "auto",
          }
        : siteURLs[0]?.origin,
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
