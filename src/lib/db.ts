import { LibsqlError } from "@libsql/client";
// The web client talks to Turso over HTTP, which is what Cloudflare Workers support.
import { createClient } from "@libsql/client/web";
import { env } from "./env";

export const db = createClient({
  url: env.DB_URL!,
  authToken: env.DB_TOKEN,
});

export const MESSAGE_MAX_LENGTH = 280;

export interface Message {
  id: string;
  body: string;
  createdAt: number;
}

/** Each user can leave one message, so this returns it or null. */
export async function getMessageByUser(userId: string): Promise<Message | null> {
  const result = await db.execute({
    sql: `select id, body, createdAt from message where userId = ?`,
    args: [userId],
  });
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    body: String(row.body),
    createdAt: Number(row.createdAt),
  };
}

/** Saves the user's message. Returns null if they already have one. */
export async function createMessage(userId: string, body: string): Promise<Message | null> {
  const message: Message = {
    id: crypto.randomUUID(),
    body,
    createdAt: Date.now(),
  };
  try {
    await db.execute({
      sql: `insert into message (id, userId, body, createdAt) values (?, ?, ?, ?)`,
      args: [message.id, userId, message.body, message.createdAt],
    });
  } catch (error) {
    if (error instanceof LibsqlError && error.code.startsWith("SQLITE_CONSTRAINT")) return null;
    throw error;
  }
  return message;
}

export interface TreeMessage extends Message {
  userId: string;
  /** Author's first name only, since the tree is public. */
  firstName: string;
}

/** Every message, oldest first, so existing ornaments keep their spot as new ones arrive. */
export async function listTreeMessages(): Promise<TreeMessage[]> {
  const result = await db.execute(
    `select m.id, m.userId, m.body, m.createdAt, u.name
     from message m join user u on u.id = m.userId
     order by m.createdAt asc, m.id asc`,
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    userId: String(row.userId),
    body: String(row.body),
    createdAt: Number(row.createdAt),
    firstName: String(row.name).trim().split(/\s+/)[0] || "Someone",
  }));
}
