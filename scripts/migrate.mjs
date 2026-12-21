// Creates the app's own tables (auth tables are handled by the better-auth CLI).
// Safe to run repeatedly.
import "dotenv/config";
import { createClient } from "@libsql/client";

const db = createClient({ url: process.env.DB_URL, authToken: process.env.DB_TOKEN });

await db.batch(
  [
    `create table if not exists message (
      id text primary key not null,
      userId text not null references user(id) on delete cascade,
      body text not null,
      createdAt integer not null
    )`,
    // One message per user, enforced by the database.
    `drop index if exists message_userId_idx`,
    `create unique index if not exists message_userId_unique on message (userId)`,
    `create index if not exists message_createdAt_idx on message (createdAt)`,
  ],
  "write",
);

console.log("App tables are up to date.");
