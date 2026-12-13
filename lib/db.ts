import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Env = { HYPERDRIVE?: { connectionString: string } };

// One connection per request: Cloudflare Workers cannot share sockets across requests.
// In production the HYPERDRIVE binding (Cloudflare's pooled, kept-warm route to Supabase) is used when it exists;
// a direct connection from the Worker to Supabase's pooler sometimes stalled and left pages loading forever.
// connect_timeout: a stuck connection fails after 10 s (error page, user can retry) instead of hanging.
// prepare:false is required by Supabase's transaction pooler; idle_timeout closes each request's connection soon after.
function dbUrl() {
  try {
    const hd = (getCloudflareContext().env as Env).HYPERDRIVE;
    if (hd) return hd.connectionString;
  } catch {
    // next build pre-renders static pages outside the Worker, where there is no Cloudflare context.
  }
  return process.env.DATABASE_URL!;
}

export const getDb = cache(() => {
  const url = dbUrl();
  return drizzle(postgres(url, { max: 1, prepare: false, idle_timeout: 2, connect_timeout: 10, fetch_types: false }), { schema });
});
