import { and, eq, gte, lte } from "drizzle-orm";
import { getDb } from "./db";
import { attendance, leave, setting } from "./schema";
import { getHolidaySet } from "./leave-data";
import { monthEnd } from "./payroll";
import { summariseMonth, type DayRecord } from "./attendance";
import { skyliftSpans } from "./skylift-data";

export const GRACE_KEY = "late_grace_min";

export async function getGrace(): Promise<number> {
  const [r] = await getDb().select().from(setting).where(eq(setting.key, GRACE_KEY));
  return r ? Number(r.value) : 10;
}

/** Each staff's summary for the month, only for staff with an attendance record or a skylift job (or the one `userId`). */
export async function monthAttendance(month: string, userId?: string) {
  const db = getDb();
  const start = `${month}-01`, end = monthEnd(month);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const [rows, leaves, holidays, grace, sky] = await Promise.all([
    db.select().from(attendance).where(and(gte(attendance.date, start), lte(attendance.date, end), userId ? eq(attendance.userId, userId) : undefined)),
    db.select().from(leave).where(and(eq(leave.status, "approved"), lte(leave.startDate, end), gte(leave.endDate, start), userId ? eq(leave.userId, userId) : undefined)),
    getHolidaySet(),
    getGrace(),
    skyliftSpans(month, userId),
  ]);
  const byUser = new Map<string, { records: Map<string, DayRecord>; edited: Set<string> }>();
  if (userId) byUser.set(userId, { records: new Map(), edited: new Set() }); // one staff: show the month even with no records yet
  for (const r of rows) {
    const u = byUser.get(r.userId) ?? { records: new Map(), edited: new Set<string>() };
    u.records.set(r.date, { inMin: r.inMin, outMin: r.outMin, otMin: r.otMin });
    if (r.edited) u.edited.add(r.date);
    byUser.set(r.userId, u);
  }
  for (const id of sky.keys()) if (!byUser.has(id)) byUser.set(id, { records: new Map(), edited: new Set() });
  const upTo = end < today ? end : today;
  return new Map([...byUser].map(([id, u]) => [id, {
    ...summariseMonth(month, u.records, leaves.filter((l) => l.userId === id), holidays, grace, upTo, sky.get(id)),
    edited: u.edited,
  }]));
}
