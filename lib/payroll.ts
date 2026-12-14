import { statutory, type Citizenship, type Statutory } from "./statutory.ts"; // .ts so `node --test` can load it directly

// shortcut: one working-hours figure for lateness pay; make it a setting if staff hours differ.
export const HOURS_PER_DAY = 8;

export type PayType = "monthly" | "daily";

export type PayInput = {
  payType: PayType;
  rateSen: number; // monthly salary, or daily rate for daily-rated staff
  workedHalfDays: number; // daily-rated only
  unpaidHalfDays: number; // approved unpaid leave (monthly-rated)
  absentHalfDays: number; // absent without leave (monthly-rated)
  lateMinutes: number;
  otSen?: number; // confirmed overtime pay (lib/overtime.ts): in gross, SOCSO/EIS and PCB, but not EPF
  claimsSen: number; // reimbursements: paid with salary, outside gross, no EPF/SOCSO/EIS/PCB
  advanceSen: number; // salary advance repayment this month
  pcbSen: number; // from lib/pcb.ts, or typed by the admin
  citizenship: Citizenship;
  age: number;
  skbbk: boolean;
};

export type PayResult = Statutory & {
  basicSen: number;
  unpaidDeductSen: number;
  lateDeductSen: number;
  otSen: number;
  grossSen: number;
  netSen: number;
};

/** Employment Act: daily rate of a monthly-rated employee is salary ÷ 26. */
export const dailyRate = (payType: PayType, rateSen: number) => (payType === "monthly" ? rateSen / 26 : rateSen);

export function computePay(p: PayInput): PayResult {
  const daily = dailyRate(p.payType, p.rateSen);
  const basicSen = p.payType === "monthly" ? p.rateSen : Math.round((p.workedHalfDays / 2) * p.rateSen);
  // Daily-rated staff simply aren't paid for days not worked, so no unpaid/absent deduction.
  const unpaidDeductSen = p.payType === "monthly" ? Math.round(((p.unpaidHalfDays + p.absentHalfDays) / 2) * daily) : 0;
  const lateDeductSen = Math.round((p.lateMinutes * daily) / HOURS_PER_DAY / 60); // proportional only, no fines
  const otSen = p.otSen ?? 0;
  const epfWageSen = Math.max(0, basicSen - unpaidDeductSen - lateDeductSen);
  const grossSen = epfWageSen + otSen;
  const s = statutory({ wageSen: grossSen, epfWageSen, citizenship: p.citizenship, age: p.age, skbbk: p.skbbk });
  const netSen = grossSen - s.epfEe - s.socsoEe - s.eisEe - s.skbbkEe - p.pcbSen - p.advanceSen + p.claimsSen;
  return { ...s, basicSen, unpaidDeductSen, lateDeductSen, otSen, grossSen, netSen };
}

/** Completed years of age on the last day of the wage month ("2027-01"). */
export function ageAt(birthDate: string, month: string) {
  const [y, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const age = Number(end.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return end.slice(5) < birthDate.slice(5) ? age - 1 : age;
}

export const monthEnd = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
