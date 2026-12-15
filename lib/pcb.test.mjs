import { test } from "node:test";
import assert from "node:assert/strict";
import { pcb } from "./pcb.ts";

// Exhibit 5 of LHDN's 2026 MTD specification: married, wife working (category 3), 3 children,
// RM5,500 salary, EPF RM605.
const base = { category: 3, children: 3, grossSen: 550_000, epfSen: 60_500 };

test("LHDN example: January = RM110.00", () => {
  assert.equal(pcb({ ...base, month: 1, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 }), 11_000);
});

test("LHDN example: February = RM110.00", () => {
  assert.equal(pcb({ ...base, month: 2, ytdGrossSen: 550_000, ytdEpfSen: 60_500, ytdPcbSen: 11_000 }), 11_000);
});

test("low income pays nothing; under RM10 is not deducted", () => {
  // RM2,600 single: P ≈ 31,200 − 3,432 − 9,000 → band 20k, tax ≈ 66 → RM5.50/month → 0.
  assert.equal(pcb({ category: 1, children: 0, month: 1, grossSen: 260_000, epfSen: 28_600, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 }), 0);
  assert.equal(pcb({ category: 1, children: 0, month: 1, grossSen: 100_000, epfSen: 11_000, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 }), 0);
});

test("category 2 gets spouse relief and children; category 1 ignores children", () => {
  const p = { children: 2, month: 1, grossSen: 800_000, epfSen: 88_000, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 };
  const single = pcb({ ...p, category: 1 });
  assert.equal(single, pcb({ ...p, category: 1, children: 0 }));
  assert.ok(pcb({ ...p, category: 2 }) < pcb({ ...p, category: 3 }));
  assert.ok(pcb({ ...p, category: 3 }) < single);
  assert.equal(single % 5, 0); // rounded to 5 sen
});

test("December spreads what is left over one month and never goes negative", () => {
  const p = { category: 1, children: 0, month: 12, grossSen: 550_000, epfSen: 60_500, ytdGrossSen: 550_000 * 11, ytdEpfSen: 60_500 * 11 };
  assert.equal(pcb({ ...p, ytdPcbSen: 99_999_999 }), 0);
  assert.ok(pcb({ ...p, ytdPcbSen: 0 }) > 0);
});

test("TP1 deductions lower PCB; zakat comes off the net MTD", () => {
  const p = { category: 1, children: 0, month: 1, grossSen: 600_000, epfSen: 66_000, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 };
  const plain = pcb(p);
  assert.ok(pcb({ ...p, lpSen: 250_000 }) < plain);
  assert.equal(pcb({ ...p, lpSen: 250_000 }), pcb({ ...p, ytdLpSen: 100_000, lpSen: 150_000 }));
  assert.equal(pcb({ ...p, zakatSen: 5_000 }), plain - 5_000);
  assert.equal(pcb({ ...p, zakatSen: 99_999_999 }), 0);
  // Zakat paid in earlier months counts against the year's tax like PCB already deducted.
  assert.equal(pcb({ ...p, month: 2, ytdGrossSen: 600_000, ytdEpfSen: 66_000, ytdPcbSen: plain - 5_000, ytdZakatSen: 5_000 }),
    pcb({ ...p, month: 2, ytdGrossSen: 600_000, ytdEpfSen: 66_000, ytdPcbSen: plain }));
});
