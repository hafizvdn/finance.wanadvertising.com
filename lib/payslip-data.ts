import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { payrun, payslip, user } from "./schema";
import { yearTotals } from "./ea-data";
import { ZERO } from "./ea";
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

  // Include this payslip even while draft, so admin previews show the right YTD.
  const ytd = (await yearTotals(Number(y), { userId: p.userId, through: p.month, includeSlipId: p.id })).get(p.userId)?.total ?? ZERO;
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
