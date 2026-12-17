// Payslip calculation (pure, no DB): one staff member's payslip row for a month, from inputs already loaded.
// Used when a run starts (values from attendance and leave) and when a draft row is saved or its OT changes
// (values the admin typed win). Loading lives in payroll-data.ts `payrollInputs`.
import { ageAt, computePay, dailyRate, monthEnd, type PayType } from "./payroll.ts";
import { countHalfDays } from "./leave.ts";
import { otPaySen, type OtKind } from "./overtime.ts";
import { pcb, type PcbCategory } from "./pcb.ts";
import { tp1ForMonth, type Tp1Claim } from "./tax.ts";
import type { Citizenship } from "./statutory.ts";
import type { Totals } from "./ea.ts";

export type StaffPay = {
  payType: PayType; rateSen: number; citizenship: Citizenship | null; birthDate: string | null; skbbk: boolean;
  pcbCategory: PcbCategory; children: number;
};

/** The month's attendance summary (lib/attendance.ts summariseMonth); only confirmed OT (`ot`) is paid. */
export type AttendanceSummary = {
  workedHalfDays: number; paidLeaveHalfDays: number; absentHalfDays: number; lateMinutes: number;
  days: { otKind: OtKind; ot: number }[];
};

/** Values the admin typed on a draft row. pcbSen null = auto-calculate. */
export type TypedValues = {
  workedHalfDays: number; unpaidHalfDays: number; absentHalfDays: number; lateMinutes: number; advanceSen: number;
  pcbSen: number | null;
};

export type PayslipInputs = {
  staff: StaffPay;
  month: string; // "2027-01"
  attendance?: AttendanceSummary; // none: staff without attendance records, days typed by the admin
  unpaidLeave?: { startDate: string; endDate: string; half: "am" | "pm" | null }[]; // approved, touching the month
  holidays?: Set<string>;
  claimsSen: number;
  advance?: { balance: number; monthly: number };
  ytd?: Partial<Totals>; // earlier months of the year (PCB's Y, K, X)
  tp1?: { before: Tp1Claim[]; current: Tp1Claim[] };
  typed?: TypedValues;
};

export function calcPayslip(i: PayslipInputs) {
  const { staff: s, month, attendance: a } = i;
  const daily = dailyRate(s.payType, s.rateSen);
  // Only overtime the admin confirmed on the attendance page is paid; always from attendance, never typed.
  const otSen = (a?.days ?? []).reduce((n, d) => n + otPaySen(d.otKind, d.ot, daily, s.payType), 0);
  const fromRecords = () => {
    const start = `${month}-01`, end = monthEnd(month);
    // Leave can run across months: count only the days inside this month.
    const unpaidHalfDays = (i.unpaidLeave ?? []).reduce((n, l) =>
      n + countHalfDays("unpaid", l.startDate > start ? l.startDate : start, l.endDate < end ? l.endDate : end, l.half, i.holidays ?? new Set()), 0);
    // shortcut: repays the sum of monthly amounts across all advances, capped at the balance; admin can edit.
    const advanceSen = i.advance && i.advance.balance > 0 ? Math.min(i.advance.monthly, i.advance.balance) : 0;
    // Absence excludes days on any approved leave, so unpaid leave isn't deducted twice.
    return {
      workedHalfDays: a ? a.workedHalfDays + a.paidLeaveHalfDays : 0, unpaidHalfDays,
      absentHalfDays: a?.absentHalfDays ?? 0, lateMinutes: a?.lateMinutes ?? 0, advanceSen, pcbSen: null,
    };
  };
  const { pcbSen: typedPcb, ...days } = i.typed ?? fromRecords();
  const input = {
    ...days, otSen, claimsSen: i.claimsSen, pcbSen: 0,
    payType: s.payType, rateSen: s.rateSen, citizenship: s.citizenship ?? "citizen",
    age: s.birthDate ? ageAt(s.birthDate, month) : 30, skbbk: s.skbbk,
  };
  // PCB from this month's gross and EPF unless the admin typed one. TP1 reliefs and zakat feed ΣLP, LP1 and Z;
  // EPF for the year is estimated for C11's shared limit.
  const first = computePay(input);
  const m = Number(month.slice(5));
  const ytd = i.ytd ?? {};
  const epfYear = (ytd.epfSen ?? 0) + first.epfEe * (13 - m);
  const pcbSen = typedPcb ?? pcb({
    category: s.pcbCategory, children: s.children, month: m,
    grossSen: first.grossSen, epfSen: first.epfEe,
    ytdGrossSen: ytd.grossSen ?? 0, ytdEpfSen: ytd.epfSen ?? 0, ytdPcbSen: ytd.pcbSen ?? 0,
    ...tp1ForMonth(i.tp1?.before ?? [], i.tp1?.current ?? [], epfYear),
  });
  const final = { ...input, pcbSen };
  return { ...final, ...computePay(final), pcbManual: typedPcb !== null };
}
