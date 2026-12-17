// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcPayslip } from "./payslip-calc.ts";
import { otPaySen } from "./overtime.ts";
import { pcb } from "./pcb.ts";

const staff = { payType: "monthly", rateSen: 260_000, citizenship: "citizen", birthDate: "1990-05-01", skbbk: true, pcbCategory: 1, children: 0 };
const att = (days = [], extra = {}) => ({ workedHalfDays: 40, paidLeaveHalfDays: 2, absentHalfDays: 0, lateMinutes: 0, days, ...extra });
const typed = { workedHalfDays: 44, unpaidHalfDays: 0, absentHalfDays: 0, lateMinutes: 0, advanceSen: 0, pcbSen: null };

test("unpaid leave across the month boundary counts only days inside the month", () => {
  // Wed 27 Jan 2027 – Tue 2 Feb 2027: in January, Wed–Fri (6) + Sat (1) = 7 half-days; Sunday is rest.
  const r = calcPayslip({ staff, month: "2027-01", claimsSen: 0, unpaidLeave: [{ startDate: "2027-01-27", endDate: "2027-02-02", half: null }], holidays: new Set() });
  assert.equal(r.unpaidHalfDays, 7);
  // A public holiday inside the leave is not counted.
  const h = calcPayslip({ staff, month: "2027-01", claimsSen: 0, unpaidLeave: [{ startDate: "2027-01-27", endDate: "2027-02-02", half: null }], holidays: new Set(["2027-01-28"]) });
  assert.equal(h.unpaidHalfDays, 5);
});

test("advance repayment is the monthly amount, capped at the balance", () => {
  assert.equal(calcPayslip({ staff, month: "2027-01", claimsSen: 0, advance: { balance: 50_000, monthly: 20_000 } }).advanceSen, 20_000);
  assert.equal(calcPayslip({ staff, month: "2027-01", claimsSen: 0, advance: { balance: 5_000, monthly: 20_000 } }).advanceSen, 5_000);
  assert.equal(calcPayslip({ staff, month: "2027-01", claimsSen: 0, advance: { balance: 0, monthly: 20_000 } }).advanceSen, 0);
});

test("OT pay is the sum of confirmed OT per day; unchecked days (ot 0) pay nothing", () => {
  const days = [{ otKind: "normal", ot: 120 }, { otKind: "rest", ot: 240 }, { otKind: "normal", ot: 0 }];
  const r = calcPayslip({ staff, month: "2027-01", claimsSen: 0, attendance: att(days) });
  const daily = 260_000 / 26;
  assert.equal(r.otSen, otPaySen("normal", 120, daily, "monthly") + otPaySen("rest", 240, daily, "monthly"));
  assert.ok(r.otSen > 0);
  assert.equal(r.grossSen, 260_000 + r.otSen);
});

test("typed values win over attendance, but OT always comes from attendance", () => {
  const days = [{ otKind: "normal", ot: 60 }];
  const auto = calcPayslip({ staff, month: "2027-01", claimsSen: 0, attendance: att(days, { absentHalfDays: 4, lateMinutes: 30 }) });
  assert.equal(auto.absentHalfDays, 4);
  assert.equal(auto.workedHalfDays, 42); // worked + paid leave
  const r = calcPayslip({ staff, month: "2027-01", claimsSen: 0, attendance: att(days, { absentHalfDays: 4, lateMinutes: 30 }), typed: { ...typed, absentHalfDays: 1, advanceSen: 3_000 } });
  assert.equal(r.absentHalfDays, 1);
  assert.equal(r.lateMinutes, 0);
  assert.equal(r.advanceSen, 3_000);
  assert.equal(r.otSen, auto.otSen);
});

test("a typed PCB is kept and marked manual; blank PCB is auto", () => {
  const manual = calcPayslip({ staff, month: "2027-01", claimsSen: 0, typed: { ...typed, pcbSen: 1_234 } });
  assert.equal(manual.pcbSen, 1_234);
  assert.equal(manual.pcbManual, true);
  const auto = calcPayslip({ staff, month: "2027-01", claimsSen: 0, typed });
  assert.equal(auto.pcbManual, false);
});

test("YTD reaches PCB: LHDN example, February = RM110.00", () => {
  // Same case as pcb.test.mjs: category 3, 3 children, RM5,500, EPF RM605.
  const s = { ...staff, rateSen: 550_000, pcbCategory: 3, children: 3 };
  const ytd = { grossSen: 550_000, epfSen: 60_500, pcbSen: 11_000 };
  const r = calcPayslip({ staff: s, month: "2027-02", claimsSen: 10_000, ytd });
  assert.equal(r.epfEe, 60_500);
  assert.equal(r.pcbSen, 11_000);
  assert.equal(r.netSen, r.grossSen - r.epfEe - r.socsoEe - r.eisEe - r.skbbkEe - 11_000 + 10_000);
  // Without YTD the formula sees a different year so far.
  const noYtd = calcPayslip({ staff: s, month: "2027-02", claimsSen: 0 });
  assert.equal(noYtd.pcbSen, pcb({ category: 3, children: 3, month: 2, grossSen: 550_000, epfSen: 60_500, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 }));
});

test("TP1 claims lower PCB", () => {
  const s = { ...staff, rateSen: 600_000 };
  const plain = calcPayslip({ staff: s, month: "2027-01", claimsSen: 0 });
  const relief = calcPayslip({ staff: s, month: "2027-01", claimsSen: 0, tp1: { before: [], current: [{ code: "D1a", amountSen: 10_000 }] } });
  assert.ok(relief.pcbSen < plain.pcbSen);
});

test("staff without attendance records: 0 worked days, no OT, no absence", () => {
  const r = calcPayslip({ staff: { ...staff, payType: "daily", rateSen: 10_000 }, month: "2027-01", claimsSen: 0 });
  assert.equal(r.workedHalfDays, 0);
  assert.equal(r.absentHalfDays, 0);
  assert.equal(r.otSen, 0);
  assert.equal(r.basicSen, 0);
});
