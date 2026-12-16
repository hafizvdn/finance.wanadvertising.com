import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, username } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "./db";
import * as schema from "./schema";

export const getAuth = cache(() =>
  betterAuth({
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    // Only admins create accounts (admin page), nobody signs up themselves.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
    // Rolling: each day of use extends it, so a lost phone's session ends after a week unused.
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    // On the session so the menu can show Skylift to operators without another query; only admins change it (input: false).
    user: { additionalFields: { skyliftOperator: { type: "boolean", required: false, defaultValue: false, input: false } } },
    plugins: [
      username({ displayUsername: false }),
      admin(), // roles: "user" (shown as Staf) and "admin"
      nextCookies(), // must stay last: lets server actions set the session cookie
    ],
  }),
);

export const getSession = cache(async () =>
  getAuth().api.getSession({ headers: await headers() }),
);

export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s.user;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/");
  return u;
}
