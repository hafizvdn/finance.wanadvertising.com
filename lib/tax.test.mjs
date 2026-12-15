import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedRelief, estimateYear, rebate, scheduleTax, tp1ForMonth } from "./tax.ts";
import { pcb } from "./pcb.ts";

const RM = (n) => Math.round(n * 100);

test("schedule: tax at each band start, then the band rate", () => {
  assert.equal(scheduleTax(RM(5_000)), 0);
  assert.equal(scheduleTax(RM(20_000)), RM(150));
  assert.equal(scheduleTax(RM(35_000)), RM(600));
  assert.equal(scheduleTax(RM(50_000)), RM(1_500));
  assert.equal(scheduleTax(RM(60_000)), RM(2_600)); // 1,500 + 10,000 × 11%
  assert.equal(scheduleTax(RM(100_000)), RM(9_400));
  assert.equal(scheduleTax(0), 0);
});

test("rebate: RM400 (RM800 category 2) only up to RM35,000 chargeable", () => {
  assert.equal(rebate(RM(35_000), 1), RM(400));
  assert.equal(rebate(RM(35_000), 2), RM(800));
  assert.equal(rebate(RM(35_000.01), 1), 0);
});

test("TP1 item sub-limits and group limits", () => {
  assert.equal(allowedRelief([{ code: "C5b", amountSen: RM(3_000) }]), RM(2_500));
  assert.equal(allowedRelief([{ code: "C1c", amountSen: RM(1_500) }, { code: "C1a", amountSen: RM(7_500) }]), RM(8_000));
  assert.equal(allowedRelief([{ code: "C1c", amountSen: RM(1_500) }, { code: "C1a", amountSen: RM(2_000) }]), RM(3_000));
  assert.equal(allowedRelief([{ code: "C4f", amountSen: RM(12_000) }]), RM(10_000));
  assert.equal(allowedRelief([{ code: "C14", amountSen: RM(500) }]), RM(350));
  assert.equal(allowedRelief([{ code: "D1a", amountSen: RM(500) }]), 0); // zakat is a rebate, not a relief
  assert.equal(allowedRelief([{ code: "X9", amountSen: RM(500) }]), 0); // unknown code
});

test("C11 shares its limits with mandatory EPF", () => {
  assert.equal(allowedRelief([{ code: "C11b", amountSen: RM(5_000) }], RM(4_000)), RM(3_000));
  assert.equal(allowedRelief([{ code: "C11a", amountSen: RM(2_000) }], RM(3_000)), RM(1_000));
  assert.equal(allowedRelief([{ code: "C11a", amountSen: RM(2_000) }], RM(5_000)), 0);
  assert.equal(allowedRelief([{ code: "C11a", amountSen: RM(2_000) }, { code: "C11b", amountSen: RM(3_000) }], RM(3_000)), RM(4_000));
});

test("tp1ForMonth: limits apply to the running total; zakat split into earlier and this month", () => {
  const before = [{ code: "C5a", amountSen: RM(2_000) }, { code: "D1a", amountSen: RM(100) }];
  const now = [{ code: "C5c", amountSen: RM(1_000) }, { code: "D1a", amountSen: RM(50) }];
  assert.deepEqual(tp1ForMonth(before, now), { ytdLpSen: RM(2_000), lpSen: RM(500), ytdZakatSen: RM(100), zakatSen: RM(50) });
});

test("yearly estimate matches December PCB when the whole year is known", () => {
  // RM6,000 a month, single, EPF RM660: chargeable 72,000 − 4,000 − 9,000 = 59,000 → RM2,490.
  const e = estimateYear({ category: 1, children: 0, grossSen: RM(72_000), epfSen: RM(7_920), perkesoSen: 0, claims: [], pcbPaidSen: 0 });
  assert.equal(e.chargeableSen, RM(59_000));
  assert.equal(e.finalTaxSen, RM(2_490));
  const dec = pcb({ category: 1, children: 0, month: 12, grossSen: RM(6_000), epfSen: RM(660), ytdGrossSen: RM(66_000), ytdEpfSen: RM(7_260), ytdPcbSen: 0 });
  assert.equal(dec, e.finalTaxSen);
});

test("estimate: reliefs, PERKESO from payslips, rebate, zakat and balance", () => {
  const e = estimateYear({
    category: 2, children: 2, grossSen: RM(60_000), epfSen: RM(6_600), perkesoSen: RM(300),
    claims: [{ code: "C5b", amountSen: RM(3_000) }, { code: "C14", amountSen: RM(100) }, { code: "D1a", amountSen: RM(300) }],
    pcbPaidSen: RM(500),
  });
  // Reliefs: 9,000 + 4,000 spouse + 4,000 kids + 4,000 EPF + 2,500 lifestyle + 300 PERKESO = 23,800.
  assert.equal(e.reliefs, RM(23_800));
  assert.equal(e.chargeableSen, RM(36_200)); // tax 600 + 1,200 × 6% = 672; above RM35k so no rebate
  assert.equal(e.taxSen, RM(672));
  assert.equal(e.rebateSen, 0);
  assert.equal(e.zakatSen, RM(300));
  assert.equal(e.finalTaxSen, RM(372));
  assert.equal(e.balanceSen, RM(-128)); // refund
});

test("estimate: rebate and zakat never take tax below zero", () => {
  const e = estimateYear({ category: 1, children: 0, grossSen: RM(43_000), epfSen: RM(4_000), perkesoSen: 0, claims: [{ code: "D1a", amountSen: RM(500) }], pcbPaidSen: 0 });
  // chargeable 30,000 → tax 450 − 400 rebate = 50; zakat counts only up to 50.
  assert.equal(e.taxSen, RM(450));
  assert.equal(e.rebateSen, RM(400));
  assert.equal(e.zakatSen, RM(50));
  assert.equal(e.finalTaxSen, 0);
});
