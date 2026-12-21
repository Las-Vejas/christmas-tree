// better-auth CLI entry (used by `pnpm db:migrate`). Runs in Node, so it reads .env
// instead of the Worker bindings that src/lib/auth.ts uses.
import "dotenv/config";
import { createClient } from "@libsql/client";
import { createAuth } from "../src/lib/auth-config";

export const { auth } = createAuth(
  process.env,
  createClient({ url: process.env.DB_URL!, authToken: process.env.DB_TOKEN }),
);
