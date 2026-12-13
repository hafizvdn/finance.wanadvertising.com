import { and, eq, gte, lte, sql } from "drizzle-orm";
import { getDb } from "./db";
import { payrun, payslip, yearTotal } from "./schema";
import { addTotals, type Totals } from "./ea";

/** Per staff for one year: final payslips, manual totals (months outside the app), and their sum. */
export async function yearTotals(year: number, userId?: string) {
  const db = getDb();
  const [slips, manual] = await Promise.all([
    db.select({
      userId: payslip.userId,
      grossSen: sql<number>`sum(${payslip.grossSen})::int`,
      epfSen: sql<number>`sum(${payslip.epfEe})::int`,
      socsoSen: sql<number>`sum(${payslip.socsoEe} + ${payslip.skbbkEe})::int`,
      eisSen: sql<number>`sum(${payslip.eisEe})::int`,
      pcbSen: sql<number>`sum(${payslip.pcbSen})::int`,
    }).from(payslip).innerJoin(payrun, eq(payslip.month, payrun.month))
      .where(and(eq(payrun.status, "final"), gte(payslip.month, `${year}-01`), lte(payslip.month, `${year}-12`),
        userId ? eq(payslip.userId, userId) : undefined))
      .groupBy(payslip.userId),
    db.select().from(yearTotal).where(and(eq(yearTotal.year, year), userId ? eq(yearTotal.userId, userId) : undefined)),
  ]);
  const ids = new Set([...slips.map((s) => s.userId), ...manual.map((m) => m.userId)]);
  return new Map([...ids].map((id) => {
    const fromSlips = addTotals(slips.find((s) => s.userId === id));
    const m = manual.find((x) => x.userId === id);
    const fromManual: Totals | null = m ? addTotals(m) : null;
    return [id, { fromSlips, manual: fromManual, total: addTotals(fromSlips, fromManual) }];
  }));
}
