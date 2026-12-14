import { test } from "node:test";
import assert from "node:assert/strict";
import { ageAt, computePay, monthEnd } from "./payroll.ts";

const base = {
  payType: "monthly", rateSen: 260_000, workedHalfDays: 0, unpaidHalfDays: 0, absentHalfDays: 0, lateMinutes: 0,
  claimsSen: 0, advanceSen: 0, pcbSen: 0, citizenship: "citizen", age: 30, skbbk: true,
};

test("monthly-rated: full month", () => {
  const r = computePay(base); // RM2,600
  assert.equal(r.grossSen, 260_000);
  assert.equal(r.epfEe, 28_600); // 11% of 2,600
  assert.equal(r.socsoEe, 1_275); // 2,500.01–2,600 band
  assert.equal(r.eisEe, 510);
  assert.equal(r.skbbkEe, 1_915);
  assert.equal(r.netSen, 260_000 - 28_600 - 1_275 - 510 - 1_915);
});

test("monthly-rated: unpaid leave, absence and lateness reduce gross by the ÷26 daily rate", () => {
  // daily = 2,600/26 = RM100; 1.5 days unpaid + 1 day absent = RM250; 48 min late = 100/8/60*48 = RM10
  const r = computePay({ ...base, unpaidHalfDays: 3, absentHalfDays: 2, lateMinutes: 48 });
  assert.equal(r.unpaidDeductSen, 25_000);
  assert.equal(r.lateDeductSen, 1_000);
  assert.equal(r.grossSen, 234_000);
  assert.equal(r.epfEe, 25_800); // 11% of 2,340 = 257.40, rounded up to the ringgit
});

test("claims and advances affect net only; PCB deducted as entered", () => {
  const plain = computePay(base);
  const r = computePay({ ...base, claimsSen: 12_345, advanceSen: 20_000, pcbSen: 1_500 });
  assert.equal(r.grossSen, plain.grossSen);
  assert.equal(r.epfEe, plain.epfEe);
  assert.equal(r.netSen, plain.netSen + 12_345 - 20_000 - 1_500);
});

test("daily-rated: paid for days worked", () => {
  const r = computePay({ ...base, payType: "daily", rateSen: 8_000, workedHalfDays: 45, unpaidHalfDays: 4 }); // 22.5 days × RM80
  assert.equal(r.basicSen, 180_000);
  assert.equal(r.unpaidDeductSen, 0);
  assert.equal(r.grossSen, 180_000);
});

test("ageAt and monthEnd", () => {
  assert.equal(ageAt("1967-01-31", "2027-01"), 60);
  assert.equal(ageAt("1967-02-01", "2027-01"), 59);
  assert.equal(monthEnd("2027-02"), "2027-02-28");
  assert.equal(monthEnd("2028-02"), "2028-02-29");
});

test("overtime: in gross and SOCSO/EIS, but not in EPF wages", () => {
  const plain = computePay(base), r = computePay({ ...base, otSen: 50_000 }); // + RM500 OT
  assert.equal(r.otSen, 50_000);
  assert.equal(r.grossSen, 310_000);
  assert.equal(r.epfEe, plain.epfEe); // EPF still on RM2,600
  assert.ok(r.socsoEe > plain.socsoEe && r.eisEe > plain.eisEe); // higher band at RM3,100
  assert.equal(r.netSen, 310_000 - r.epfEe - r.socsoEe - r.eisEe - r.skbbkEe);
});
