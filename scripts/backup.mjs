// Back up the database to a local file (same format as the nightly R2 backups).
// Usage: node --env-file=.env.local scripts/backup.mjs        -> backups/YYYY-MM-DD.json.gz
// The file holds salaries, IC and bank numbers and password hashes: keep it private.
import { mkdir, writeFile } from "node:fs/promises";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../lib/schema.ts";
import { backupKey, dumpAll, gzipJson } from "../lib/backup.ts";

const client = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
try {
  const backup = await dumpAll(drizzle(client, { schema }));
  const file = backupKey(); // backups/<date>.json.gz
  await mkdir("backups", { recursive: true });
  await writeFile(file, await gzipJson(backup));
  const rows = Object.entries(backup.tables).map(([t, r]) => `${t} ${r.length}`).join(", ");
  console.log(`Saved ${file} (${rows})`);
} finally {
  await client.end();
}
