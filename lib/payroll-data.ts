import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "./db";
import { advance, payrun, payslip, setting } from "./schema";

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
