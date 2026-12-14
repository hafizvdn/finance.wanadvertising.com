import { and, eq, gte, lte, sql } from "drizzle-orm";
import { getDb } from "./db";
import { payrun, payslip, user, yearTotal } from "./schema";
import { formatRM } from "./money";
import { getCompany } from "./payroll-data";

export const MONTHS = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];

type Line = [string, number];

/**
 * Everything a payslip shows, for the page and the PDF. Returns null when this viewer may not see it:
 * staff see their own finalised payslips only; admin sees any, drafts included.
 */
export async function loadPayslip(id: number, viewer: { id: string; role?: string | null }) {
  if (!Number.isInteger(id)) return null;
  const db = getDb();
  const [row] = await db.select({ p: payslip, u: user, status: payrun.status }).from(payslip)
    .innerJoin(user, eq(payslip.userId, user.id)).innerJoin(payrun, eq(payslip.month, payrun.month)).where(eq(payslip.id, id));
  if (!row || (viewer.role !== "admin" && (row.p.userId !== viewer.id || row.status !== "final"))) return null;
  const { p, u } = row;
  const [y, m] = p.month.split("-");

  const [ytd] = await db.select({
    gross: sql<number>`sum(${payslip.grossSen})::int`,
    epf: sql<number>`sum(${payslip.epfEe})::int`,
    socso: sql<number>`sum(${payslip.socsoEe} + ${payslip.skbbkEe})::int`,
    eis: sql<number>`sum(${payslip.eisEe})::int`,
    pcb: sql<number>`sum(${payslip.pcbSen})::int`,
    net: sql<number>`sum(${payslip.netSen})::int`,
  }).from(payslip).innerJoin(payrun, eq(payslip.month, payrun.month)).where(and(
    eq(payslip.userId, p.userId), gte(payslip.month, `${y}-01`), lte(payslip.month, p.month),
    // Include this payslip even while draft, so admin previews show the right YTD.
    sql`(${payrun.status} = 'final' or ${payslip.id} = ${p.id})`,
  ));
  // Months run outside the app (admin-entered) count towards YTD too, as they do for PCB.
  const [manual] = await db.select().from(yearTotal).where(and(eq(yearTotal.userId, p.userId), eq(yearTotal.year, Number(y))));
  if (manual) {
    ytd.gross += manual.grossSen; ytd.epf += manual.epfSen; ytd.socso += manual.socsoSen; ytd.eis += manual.eisSen; ytd.pcb += manual.pcbSen;
  }
  const c = await getCompany();

  const earnings: Line[] = [
    [p.payType === "daily" ? `Gaji Pokok / Basic (${p.workedHalfDays / 2} hari × ${formatRM(p.rateSen)})` : "Gaji Pokok / Basic Pay", p.basicSen],
    ...(p.otSen ? [["Lebih Masa / Overtime", p.otSen] as Line] : []),
  ];
  const deductions: Line[] = [
    ...(p.unpaidDeductSen ? [[`Cuti Tanpa Gaji / Tidak Hadir · Unpaid Leave / Absence (${(p.unpaidHalfDays + p.absentHalfDays) / 2} hari)`, p.unpaidDeductSen] as Line] : []),
    ...(p.lateDeductSen ? [[`Lewat / Lateness (${p.lateMinutes} min)`, p.lateDeductSen] as Line] : []),
  ];
  const statutoryRows: Line[] = [
    ["KWSP / EPF", p.epfEe], ["PERKESO / SOCSO", p.socsoEe], ["Lindung 24 Jam (SKBBK)", p.skbbkEe],
    ["SIP / EIS", p.eisEe], ["PCB / MTD", p.pcbSen], ["Pendahuluan Gaji / Salary Advance", p.advanceSen],
  ];
  return {
    p, u, c, ytd, earnings, deductions, statutoryRows,
    final: row.status === "final", year: y, monthLabel: `${MONTHS[Number(m) - 1]} ${y}`,
  };
}

export type PayslipData = NonNullable<Awaited<ReturnType<typeof loadPayslip>>>;
