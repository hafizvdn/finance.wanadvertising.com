import { cache } from "react";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// One connection per request: Cloudflare Workers cannot share sockets across requests.
// prepare:false is required by Supabase's transaction pooler.
// idle_timeout closes each request's connection soon after, so they don't pile up and exhaust the pool.
export const getDb = cache(() =>
  drizzle(postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, idle_timeout: 2 }), { schema }),
);
