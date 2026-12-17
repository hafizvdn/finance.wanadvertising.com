// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { addTotals, isEmpty, mergeYear, staffCanSeeEa, defaultEaYear, ZERO } from "./ea.ts";

test("manual totals plus payslips", () => {
  const manual = { grossSen: 300000, epfSen: 33000, socsoSen: 1500, eisSen: 600, pcbSen: 0 };
  const payslips = { grossSen: 900000, epfSen: 99000, socsoSen: 4500, eisSen: 1800, pcbSen: 12000 };
  assert.deepEqual(addTotals(manual, payslips, null), { grossSen: 1200000, epfSen: 132000, socsoSen: 6000, eisSen: 2400, pcbSen: 12000, netSen: 0 });
  assert.deepEqual(addTotals({ grossSen: 5 }), { ...ZERO, grossSen: 5 });
  assert.ok(isEmpty(addTotals()));
});

test("year-to-date: payslip sums plus manual totals, per staff; manual-only staff included", () => {
  const ytd = mergeYear(
    [{ userId: "a", grossSen: 500000, epfSen: 55000, pcbSen: 1000, netSen: 430000 }],
    [{ userId: "a", year: 2026, grossSen: 300000, epfSen: 33000, socsoSen: 0, eisSen: 0, pcbSen: 500 },
     { userId: "b", year: 2026, grossSen: 100000, epfSen: 11000, socsoSen: 0, eisSen: 0, pcbSen: 0 }],
  );
  assert.deepEqual(ytd.get("a").total, { grossSen: 800000, epfSen: 88000, socsoSen: 0, eisSen: 0, pcbSen: 1500, netSen: 430000 });
  assert.equal(ytd.get("a").fromSlips.grossSen, 500000);
  assert.deepEqual(ytd.get("b").fromSlips, ZERO);
  assert.equal(ytd.get("b").total.grossSen, 100000);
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
