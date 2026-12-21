import { createAuth } from "./auth-config";
import { db } from "./db";
import { env } from "./env";

export const { auth, oauthProvider } = createAuth(env, db);
