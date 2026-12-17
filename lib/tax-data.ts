import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "./db";
import { payrun, payslip, taxClaim, user } from "./schema";
import { estimateYear, type Tp1Claim } from "./tax";
import { ZERO } from "./ea";
import { yearTotals } from "./ea-data";

/** TP1 claims for one year, oldest month first; one staff or everyone. */
export async function taxClaims(year: number, userId?: string) {
  return getDb().select().from(taxClaim)
    .where(and(gte(taxClaim.month, `${year}-01`), lte(taxClaim.month, `${year}-12`), userId ? eq(taxClaim.userId, userId) : undefined))
    .orderBy(asc(taxClaim.month), asc(taxClaim.id));
}

/** Per staff, for PCB in `month`: TP1 claims from earlier months of the year, and this month's. */
export async function tp1ByStaff(month: string) {
  const rows = await taxClaims(Number(month.slice(0, 4)));
  const out = new Map<string, { before: Tp1Claim[]; current: Tp1Claim[] }>();
  for (const r of rows) {
    if (r.month > month) continue;
    const x = out.get(r.userId) ?? { before: [], current: [] };
    (r.month === month ? x.current : x.before).push({ code: r.code, amountSen: r.amountSen });
    out.set(r.userId, x);
  }
  return out;
}

/**
 * Yearly tax estimate per staff: final payslips + months run outside the app, plus the months still to come
 * this year at the last final payslip's figures (PCB too). Past years use actual figures only.
 */
export async function yearEstimates(year: number, todayIso: string, userId?: string) {
  const db = getDb();
  const [staff, totals, claims, slips] = await Promise.all([
    db.select({ id: user.id, pcbCategory: user.pcbCategory, children: user.children }).from(user).where(userId ? eq(user.id, userId) : undefined),
    yearTotals(year, { userId }),
    taxClaims(year, userId),
    db.select().from(payslip).innerJoin(payrun, eq(payrun.month, payslip.month))
      .where(and(eq(payrun.status, "final"), gte(payslip.month, `${year}-01`), lte(payslip.month, `${year}-12`), userId ? eq(payslip.userId, userId) : undefined))
      .orderBy(asc(payslip.month)),
  ]);
  const thisYear = Number(todayIso.slice(0, 4));
  const out = new Map<string, { estimate: ReturnType<typeof estimateYear>; grossSen: number; pcbPaidSen: number; remaining: number; claims: typeof claims }>();
  for (const s of staff) {
    const total = totals.get(s.id)?.total ?? ZERO;
    const mine = claims.filter((c) => c.userId === s.id);
    if (!total.grossSen && !mine.length) continue;
    const last = slips.filter((r) => r.payslip.userId === s.id).at(-1)?.payslip;
    const remaining = last && year === thisYear ? 12 - Number(last.month.slice(5)) : 0;
    const per = (sen: number) => (last ? sen * remaining : 0);
    const grossSen = total.grossSen + per(last?.grossSen ?? 0), pcbPaidSen = total.pcbSen + per(last?.pcbSen ?? 0);
    const estimate = estimateYear({
      category: s.pcbCategory, children: s.children, grossSen,
      epfSen: total.epfSen + per(last?.epfEe ?? 0),
      perkesoSen: total.socsoSen + total.eisSen + per((last?.socsoEe ?? 0) + (last?.skbbkEe ?? 0) + (last?.eisEe ?? 0)),
      claims: mine.map((c) => ({ code: c.code, amountSen: c.amountSen })),
      pcbPaidSen,
    });
    out.set(s.id, { estimate, grossSen, pcbPaidSen, remaining, claims: mine });
  }
  return out;
}
