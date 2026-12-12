import { and, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { leave, leaveAdjustment, publicHoliday, setting } from "./schema";
import { computeBalances } from "./leave";

export const CARRY_KEY = "carry_over_max_days";

export async function getHolidaySet(): Promise<Set<string>> {
  const rows = await getDb().select({ date: publicHoliday.date }).from(publicHoliday);
  return new Set(rows.map((r) => r.date));
}

export async function getCarryMax(): Promise<number> {
  const [r] = await getDb().select().from(setting).where(eq(setting.key, CARRY_KEY));
  return r ? Number(r.value) : 5;
}

/** All leave years up to `year` are needed for carry-over, so load the staff's full history (small). */
export async function getBalances(userId: string, joinedOn: string | null, year: number) {
  const db = getDb();
  const yearOf = sql<number>`extract(year from ${leave.startDate})::int`;
  const [leaves, adjustments, carryMax] = await Promise.all([
    db.select({ year: yearOf, type: leave.type, halfDays: leave.halfDays, status: leave.status })
      .from(leave).where(and(eq(leave.userId, userId), sql`${yearOf} <= ${year}`)),
    db.select({ year: leaveAdjustment.year, type: leaveAdjustment.type, halfDays: leaveAdjustment.halfDays })
      .from(leaveAdjustment).where(eq(leaveAdjustment.userId, userId)),
    getCarryMax(),
  ]);
  return computeBalances(joinedOn, year, carryMax, leaves, adjustments);
}

export const thisYear = () => Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).slice(0, 4));
