import { inArray } from "drizzle-orm";
import { getDb } from "./db";
import { user } from "./schema";
import { monthAttendance } from "./attendance-data";
import { monthJobs, type SkyliftJob } from "./skylift-data";
import { reconcileDay } from "./reconcile";
import type { Day } from "./attendance";

export type RecRow = ReturnType<typeof reconcileDay> & { userId: string; name: string; day: Day; jobs: SkyliftJob[] };

/** Every staff-day of the month that has skylift jobs, an OT suggestion or an OT decision, oldest first. */
export async function reconcileMonth(month: string): Promise<RecRow[]> {
  const [att, jobs] = await Promise.all([monthAttendance(month), monthJobs(month)]);
  const ids = [...att.keys()];
  const names = ids.length
    ? new Map((await getDb().select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids))).map((u) => [u.id, u.name]))
    : new Map<string, string>();
  const jobsBy = new Map<string, SkyliftJob[]>();
  for (const j of [...jobs].reverse()) jobsBy.set(`${j.userId}|${j.date}`, [...(jobsBy.get(`${j.userId}|${j.date}`) ?? []), j]);
  const rows: RecRow[] = [];
  for (const [userId, a] of att) {
    const name = names.get(userId);
    if (!name) continue;
    for (const day of a.days) {
      const dj = jobsBy.get(`${userId}|${day.date}`) ?? [];
      const r = reconcileDay(day, dj);
      if (r.show) rows.push({ ...r, userId, name, day, jobs: dj });
    }
  }
  return rows.sort((x, y) => x.day.date.localeCompare(y.day.date) || x.name.localeCompare(y.name));
}
