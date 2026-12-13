// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { addTotals, isEmpty, staffCanSeeEa, defaultEaYear, ZERO } from "./ea.ts";

test("manual totals plus payslips", () => {
  const manual = { grossSen: 300000, epfSen: 33000, socsoSen: 1500, eisSen: 600, pcbSen: 0 };
  const payslips = { grossSen: 900000, epfSen: 99000, socsoSen: 4500, eisSen: 1800, pcbSen: 12000 };
  assert.deepEqual(addTotals(manual, payslips, null), { grossSen: 1200000, epfSen: 132000, socsoSen: 6000, eisSen: 2400, pcbSen: 12000 });
  assert.deepEqual(addTotals({ grossSen: 5 }), { ...ZERO, grossSen: 5 });
  assert.ok(isEmpty(addTotals()));
});

test("staff see EA only after the year ends", () => {
  assert.equal(staffCanSeeEa(2027, "2027-12-31"), false);
  assert.equal(staffCanSeeEa(2027, "2028-01-01"), true);
});

test("admin default year: last year until March", () => {
  assert.equal(defaultEaYear("2027-02-10"), 2026);
  assert.equal(defaultEaYear("2027-03-31"), 2026);
  assert.equal(defaultEaYear("2027-04-01"), 2027);
});
