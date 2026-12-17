import { and, eq, gte, lt, lte, or, sql } from "drizzle-orm";
import { getDb } from "./db";
import { payrun, payslip, yearTotal } from "./schema";
import { mergeYear } from "./ea";

/**
 * Year-to-date per staff: final payslips plus manual totals (months outside the app), and their sum.
 * The one place YTD is added up: PCB, payslips, Borang EA / E, CP8D and the tax estimate all use it.
 * - before: only months earlier than this one (PCB); through: up to and including this month (payslip YTD).
 * - includeSlipId: count this payslip even while its run is a draft (admin preview).
 */
export async function yearTotals(year: number, opts: { userId?: string; before?: string; through?: string; includeSlipId?: number } = {}) {
  const { userId, before, through, includeSlipId } = opts;
  const db = getDb();
  const [slips, manual] = await Promise.all([
    db.select({
      userId: payslip.userId,
      grossSen: sql<number>`sum(${payslip.grossSen})::int`,
      epfSen: sql<number>`sum(${payslip.epfEe})::int`,
      socsoSen: sql<number>`sum(${payslip.socsoEe} + ${payslip.skbbkEe})::int`,
      eisSen: sql<number>`sum(${payslip.eisEe})::int`,
      pcbSen: sql<number>`sum(${payslip.pcbSen})::int`,
      netSen: sql<number>`sum(${payslip.netSen})::int`,
    }).from(payslip).innerJoin(payrun, eq(payslip.month, payrun.month))
      .where(and(
        includeSlipId === undefined ? eq(payrun.status, "final") : or(eq(payrun.status, "final"), eq(payslip.id, includeSlipId)),
        gte(payslip.month, `${year}-01`), lte(payslip.month, through ?? `${year}-12`),
        before ? lt(payslip.month, before) : undefined,
        userId ? eq(payslip.userId, userId) : undefined))
      .groupBy(payslip.userId),
    db.select().from(yearTotal).where(and(eq(yearTotal.year, year), userId ? eq(yearTotal.userId, userId) : undefined)),
  ]);
  return mergeYear(slips, manual);
}
