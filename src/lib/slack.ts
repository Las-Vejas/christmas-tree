// Looks up Slack display names through cachet (https://cachet.dunkirk.sh), a public
// cache of Hack Club Slack profiles, so the app needs no Slack token of its own.

const SLACK_ID = /^[UW][A-Z0-9]{2,}$/;

export function isSlackId(value: unknown): value is string {
  return typeof value === "string" && SLACK_ID.test(value);
}

/**
 * The user's Slack display name (or real name if they never set one).
 * Null when cachet doesn't have them yet or can't be reached.
 */
export async function fetchSlackDisplayName(slackId: string): Promise<string | null> {
  if (!isSlackId(slackId)) return null;
  try {
    const res = await fetch(`https://cachet.dunkirk.sh/users/${slackId}`, {
      signal: AbortSignal.timeout(3000),
    });
    // 202 means cachet queued a fetch and returned a placeholder ("Unknown").
    if (res.status !== 200) return null;
    const data = (await res.json()) as { displayName?: unknown; realName?: unknown };
    for (const name of [data.displayName, data.realName]) {
      if (typeof name === "string" && name.trim()) return name.trim().slice(0, 80);
    }
  } catch {
    // Network error or timeout: fall back to the Hack Club name for now.
  }
  return null;
}
