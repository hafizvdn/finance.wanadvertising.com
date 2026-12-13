// Database backup and restore through Drizzle, so column names and types round-trip exactly.
// Used by the nightly cron (custom-worker.ts), scripts/backup.mjs and scripts/restore.mjs. No Next imports.
import { getTableColumns, is, sql } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema.ts";

// Sign-in sessions, verification tokens and failed-login rows are short-lived: not worth keeping (or leaking).
const SKIP = new Set(["session", "verification", "login_failure"]);

export type Backup = { version: 1; createdAt: string; tables: Record<string, Record<string, unknown>[]> };
type Db = PostgresJsDatabase<typeof schema>;

/** Tables to back up, parents before children (foreign keys), so a restore can insert in this order. */
export function tablesInOrder(): PgTable[] {
  const all = (Object.values(schema) as unknown[]).filter((t): t is PgTable => is(t, PgTable)).filter((t) => !SKIP.has(getTableConfig(t).name));
  const done = new Set<PgTable>(), out: PgTable[] = [];
  const visit = (t: PgTable) => {
    if (done.has(t)) return;
    done.add(t);
    for (const fk of getTableConfig(t).foreignKeys) {
      const parent = fk.reference().foreignTable;
      if (parent !== t && all.includes(parent)) visit(parent);
    }
    out.push(t);
  };
  all.forEach(visit);
  return out;
}

export async function dumpAll(db: Db, now = new Date()): Promise<Backup> {
  const tables: Backup["tables"] = {};
  for (const t of tablesInOrder()) tables[getTableConfig(t).name] = await db.select().from(t);
  return { version: 1, createdAt: now.toISOString(), tables };
}

/** JSON turns timestamps into strings; give Drizzle back Date objects for timestamp columns. */
export function reviveRows(t: PgTable, rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const dateKeys = Object.entries(getTableColumns(t)).filter(([, c]) => c.dataType === "date").map(([k]) => k);
  if (!dateKeys.length) return rows;
  return rows.map((r) => {
    const o = { ...r };
    for (const k of dateKeys) if (typeof o[k] === "string") o[k] = new Date(o[k] as string);
    return o;
  });
}

/** Load a backup into an EMPTY, migrated database. Refuses if it already has staff, so it can't overwrite live data. */
export async function restoreAll(db: Db, backup: Backup): Promise<Record<string, number>> {
  if (backup.version !== 1) throw new Error(`Unknown backup version ${backup.version}`);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.user);
  if (n > 0) throw new Error(`Target database already has ${n} user(s). Restore only into an empty, freshly migrated database.`);
  const counts: Record<string, number> = {};
  await db.transaction(async (tx) => {
    for (const t of tablesInOrder()) {
      const name = getTableConfig(t).name;
      const rows = reviveRows(t, backup.tables[name] ?? []);
      for (let i = 0; i < rows.length; i += 500) await tx.insert(t).values(rows.slice(i, i + 500) as never);
      counts[name] = rows.length;
      // Serial ids: move the sequence past the restored rows, or the next insert would collide.
      if (getTableConfig(t).columns.some((c) => c.name === "id" && c.columnType === "PgSerial") && rows.length) {
        await tx.execute(sql`select setval(pg_get_serial_sequence(${`"${name}"`}, 'id'), (select max(id) from ${t}))`);
      }
    }
  });
  return counts;
}

export async function gzipJson(value: unknown): Promise<Uint8Array> {
  const stream = new Blob([JSON.stringify(value)]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function gunzipJson<T>(bytes: Uint8Array | ArrayBuffer): Promise<T> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(stream).text()) as T;
}

/** R2 key for a backup, by Malaysian date: backups/2026-12-13.json.gz */
export function backupKey(now = new Date()): string {
  return `backups/${now.toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" })}.json.gz`;
}

export const KEEP_DAYS = 30;

/** Keys to delete: everything but the newest KEEP_DAYS (keys sort by date). */
export function expiredKeys(keys: string[], keep = KEEP_DAYS): string[] {
  return [...keys].sort().reverse().slice(keep);
}
