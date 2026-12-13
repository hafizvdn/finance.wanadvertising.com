// Restore a backup (nightly R2 file or scripts/backup.mjs output) into an EMPTY, freshly migrated database.
// 1. Point DATABASE_URL in .env.local at the new database and run: npm run db:migrate
// 2. node --env-file=.env.local scripts/restore.mjs backups/2026-12-13.json.gz
// Refuses to run if the database already has users, so it can't overwrite live data.
import { readFile } from "node:fs/promises";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../lib/schema.ts";
import { gunzipJson, restoreAll } from "../lib/backup.ts";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node --env-file=.env.local scripts/restore.mjs <backup.json.gz>");
  process.exit(1);
}
const client = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
try {
  const backup = await gunzipJson(await readFile(file));
  console.log(`Backup from ${backup.createdAt} -> ${new URL(process.env.DATABASE_URL).host}`);
  const counts = await restoreAll(drizzle(client, { schema }), backup);
  console.log("Restored:", Object.entries(counts).map(([t, n]) => `${t} ${n}`).join(", "));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
