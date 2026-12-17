import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { getDb } from "./db";
import { advance, leave, payrun, payslip, setting, user } from "./schema";
import { getHolidaySet } from "./leave-data";
import { monthEnd } from "./payroll";
import { monthAttendance } from "./attendance-data";
import { tp1ByStaff } from "./tax-data";
import { yearTotals } from "./ea-data";
import { calcPayslip, type TypedValues } from "./payslip-calc";

export const COMPANY_KEYS = ["company_name", "company_ssm", "company_address", "company_epf", "company_socso", "company_e_no", "company_signer", "company_signer_position"] as const;
export type Company = Record<(typeof COMPANY_KEYS)[number], string>;

export async function getCompany(): Promise<Company> {
  const rows = await getDb().select().from(setting).where(inArray(setting.key, [...COMPANY_KEYS]));
  return Object.fromEntries(COMPANY_KEYS.map((k) => [k, rows.find((r) => r.key === k)?.value ?? ""])) as Company;
}

/** Outstanding advance per staff: amounts given minus repayments on final payslips. */
export async function advanceBalances() {
  const db = getDb();
  const [given, repaid] = await Promise.all([
    db.select({ userId: advance.userId, amount: sql<number>`sum(${advance.amountSen})::int`, monthly: sql<number>`sum(${advance.monthlySen})::int` })
      .from(advance).groupBy(advance.userId),
    db.select({ userId: payslip.userId, repaid: sql<number>`sum(${payslip.advanceSen})::int` })
      .from(payslip).innerJoin(payrun, eq(payslip.month, payrun.month)).where(eq(payrun.status, "final")).groupBy(payslip.userId),
  ]);
  const repaidBy = new Map(repaid.map((r) => [r.userId, r.repaid]));
  return new Map(given.map((g) => [g.userId, { balance: g.amount - (repaidBy.get(g.userId) ?? 0), monthly: g.monthly }]));
}

/** Previous calendar month in Malaysia time: payroll for month M runs early in M+1. */
export function lastMonth() {
  const [y, m] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/**
 * Everything the payslip calculation needs for a month, per staff, except claims (startPayrun reserves those).
 * All active staff, or the one `userId` (banned or not, so an existing draft row can still be recalculated).
 */
export async function payrollInputs(month: string, userId?: string) {
  const db = getDb();
  const start = `${month}-01`, end = monthEnd(month);
  const [staff, holidays, balances, unpaid, ytd, att, tp1] = await Promise.all([
    db.select().from(user).where(userId ? eq(user.id, userId) : eq(user.banned, false)),
    getHolidaySet(),
    advanceBalances(),
    db.select().from(leave).where(and(eq(leave.type, "unpaid"), eq(leave.status, "approved"), lte(leave.startDate, end), gte(leave.endDate, start),
      userId ? eq(leave.userId, userId) : undefined)),
    yearTotals(Number(month.slice(0, 4)), { userId, before: month }),
    monthAttendance(month, userId),
    tp1ByStaff(month),
  ]);
  return staff.map((s) => ({
    staff: s, month, holidays, advance: balances.get(s.id), ytd: ytd.get(s.id)?.total,
    unpaidLeave: unpaid.filter((l) => l.userId === s.id), attendance: att.get(s.id), tp1: tp1.get(s.id),
  }));
}

/**
 * Recalculates one payslip of a draft run from current attendance OT, profile, YTD and TP1.
 * Claims stay as reserved at the start; worked/unpaid/absent/late/advance/PCB are `typed`, or kept from the row.
 * Final runs are never touched. Returns the month, or null when nothing was saved.
 */
export async function recalcDraftPayslip(id: number, typed?: TypedValues) {
  const db = getDb();
  const [row] = await db.select({ p: payslip, status: payrun.status }).from(payslip)
    .innerJoin(payrun, eq(payslip.month, payrun.month)).where(eq(payslip.id, id));
  if (!row || row.status !== "draft") return null;
  const { p } = row;
  const [inputs] = await payrollInputs(p.month, p.userId);
  if (!inputs) return null;
  // Uses the staff profile as it is now, so fixing a profile then saving the row updates its rates.
  const staff = { ...inputs.staff, payType: inputs.staff.payType ?? p.payType, rateSen: inputs.staff.rateSen ?? p.rateSen };
  await db.update(payslip).set(calcPayslip({
    ...inputs, staff, claimsSen: p.claimsSen,
    typed: typed ?? {
      workedHalfDays: p.workedHalfDays, unpaidHalfDays: p.unpaidHalfDays, absentHalfDays: p.absentHalfDays,
      lateMinutes: p.lateMinutes, advanceSen: p.advanceSen, pcbSen: p.pcbManual ? p.pcbSen : null,
    },
  })).where(eq(payslip.id, id));
  return p.month;
}

/** After an OT decision: recalculates this staff's payslip if that month's run is still a draft. */
export async function recalcDraftForDay(userId: string, date: string) {
  const [slip] = await getDb().select({ id: payslip.id }).from(payslip)
    .where(and(eq(payslip.userId, userId), eq(payslip.month, date.slice(0, 7))));
  return slip ? recalcDraftPayslip(slip.id) : null;
}
