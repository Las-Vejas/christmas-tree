import type { APIRoute } from "astro";
import { auth } from "../../lib/auth";
import { createMessage, MESSAGE_MAX_LENGTH } from "../../lib/db";

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });

export const POST: APIRoute = async ({ request }) => {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return json({ error: "You need to log in first." }, 401);

  // Only accept JSON: plain cross-site HTML forms can't send this content type.
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: "Expected JSON." }, 415);
  }

  let body: unknown;
  try {
    body = (await request.json())?.body;
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  if (typeof body !== "string" || body.trim().length === 0) {
    return json({ error: "Write a message first." }, 400);
  }

  const text = body.trim();
  if (text.length > MESSAGE_MAX_LENGTH) {
    return json({ error: `Keep it under ${MESSAGE_MAX_LENGTH} characters.` }, 400);
  }

  const message = await createMessage(session.user.id, text);
  if (!message) {
    return json({ error: "You've already left a message on the tree." }, 409);
  }
  return json({ message }, 201);
};
