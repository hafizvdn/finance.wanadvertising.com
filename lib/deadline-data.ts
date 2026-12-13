import { like } from "drizzle-orm";
import { getDb } from "./db";
import { payrun, setting } from "./schema";
import { lastMonth } from "./payroll-data";
import { deadlinesFor, dueDeadlines, monthsBetween, type DueDeadline } from "./deadlines";

/** "Done" marks are stored as settings rows: key "done:epf:2027-01", value "<ISO time> <admin user id>". */
export const DONE_PREFIX = "done:";

const todayMY = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });

/**
 * Payroll deadlines to remind the admin about today.
 * Months count from the first payroll run in the app, so nothing shows before the app is used for payroll.
 * Wages for a month count as done once its run is final; everything else needs a "done" mark.
 */
export async function getDueDeadlines(): Promise<DueDeadline[]> {
  const db = getDb();
  const [runs, marks] = await Promise.all([
    db.select({ month: payrun.month, status: payrun.status }).from(payrun),
    db.select({ key: setting.key }).from(setting).where(like(setting.key, `${DONE_PREFIX}%`)),
  ]);
  if (runs.length === 0) return [];
  const months = runs.map((r) => r.month).sort();
  const last = lastMonth();
  const end = months[months.length - 1] > last ? months[months.length - 1] : last;
  const done = new Set(marks.map((m) => m.key.slice(DONE_PREFIX.length)));
  for (const r of runs) if (r.status === "final") done.add(`wages:${r.month}`);
  return dueDeadlines(deadlinesFor(monthsBetween(months[0], end)), done, todayMY());
}
