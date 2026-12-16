import { and, asc, desc, eq, gte, isNotNull, isNull, lte } from "drizzle-orm";
import { getDb } from "./db";
import { skyliftSession, user } from "./schema";
import { monthEnd } from "./payroll";
import type { Span } from "./overtime";

const cols = {
  id: skyliftSession.id, userId: skyliftSession.userId, name: user.name, date: skyliftSession.date,
  startMin: skyliftSession.startMin, endMin: skyliftSession.endMin, note: skyliftSession.note,
  enteredLate: skyliftSession.enteredLate, createdBy: skyliftSession.createdBy,
};
export type SkyliftJob = { id: number; userId: string; name: string; date: string; startMin: number; endMin: number | null; note: string | null; enteredLate: boolean; createdBy: string };

/** Jobs running now (no Tamat yet), for everyone or one operator. */
export const runningJobs = (userId?: string): Promise<SkyliftJob[]> =>
  getDb().select(cols).from(skyliftSession).innerJoin(user, eq(user.id, skyliftSession.userId))
    .where(and(isNull(skyliftSession.endMin), userId ? eq(skyliftSession.userId, userId) : undefined))
    .orderBy(asc(skyliftSession.date), asc(skyliftSession.startMin));

/** Finished and running jobs that started in the month, newest first. */
export const monthJobs = (month: string, userId?: string): Promise<SkyliftJob[]> =>
  getDb().select(cols).from(skyliftSession).innerJoin(user, eq(user.id, skyliftSession.userId))
    .where(and(gte(skyliftSession.date, `${month}-01`), lte(skyliftSession.date, monthEnd(month)), userId ? eq(skyliftSession.userId, userId) : undefined))
    .orderBy(desc(skyliftSession.date), desc(skyliftSession.startMin));

/** Finished jobs as spans per staff per date, for the attendance OT suggestion. */
export async function skyliftSpans(month: string, userId?: string): Promise<Map<string, Map<string, Span[]>>> {
  const rows = await getDb().select({ userId: skyliftSession.userId, date: skyliftSession.date, a: skyliftSession.startMin, b: skyliftSession.endMin })
    .from(skyliftSession)
    .where(and(gte(skyliftSession.date, `${month}-01`), lte(skyliftSession.date, monthEnd(month)), isNotNull(skyliftSession.endMin),
      userId ? eq(skyliftSession.userId, userId) : undefined));
  const out = new Map<string, Map<string, Span[]>>();
  for (const r of rows) {
    const byDate = out.get(r.userId) ?? new Map<string, Span[]>();
    byDate.set(r.date, [...(byDate.get(r.date) ?? []), [r.a, r.b!]]);
    out.set(r.userId, byDate);
  }
  return out;
}

/** Staff the admin marked as skylift operators (active accounts). */
export const operators = () =>
  getDb().select({ id: user.id, name: user.name }).from(user)
    .where(and(eq(user.skyliftOperator, true), eq(user.banned, false))).orderBy(user.name);
