// PCB / MTD for normal monthly remuneration, LHDN "Specification for MTD Calculations Using
// Computerized Calculation for 2026" (hasil.gov.my, spesifikasi-kaedah-pengiraan-berkomputer-pcb-2026.pdf).
// All amounts in sen. Formula: MTD = [(P − M) × R + B − (Z + X)] / (n + 1)
//
// TP1 extra deductions (ΣLP, LP1) and zakat (Z, and this month's zakat off the net MTD) come from lib/tax.ts tp1ForMonth.
// shortcut: not modelled — disability reliefs (DU/SU),
// higher child reliefs (disabled / studying 18+), bonus (additional remuneration), previous
// employer's YTD, non-residents (flat 30%). Admin overrides PCB on the payslip for those cases.

/** 1 single · 2 married, spouse not working · 3 married spouse working / divorced / widowed / single with adopted child */
export type PcbCategory = 1 | 2 | 3;

const EPF_CAP = 400_000; // RM4,000: EPF qualifying for MTD per year
const SELF = 900_000; // D
const SPOUSE = 400_000; // S, category 2 only
const CHILD = 200_000; // Q per qualifying child

// Table 1: [M, R %, B for category 1 & 3, B for category 2], ringgit. B already includes the RM400 rebates.
const TABLE: [number, number, number, number][] = [
  [5_000, 1, -400, -800],
  [20_000, 3, -250, -650],
  [35_000, 6, 600, 600],
  [50_000, 11, 1_500, 1_500],
  [70_000, 19, 3_700, 3_700],
  [100_000, 25, 9_400, 9_400],
  [400_000, 26, 84_400, 84_400],
  [600_000, 28, 136_400, 136_400],
  [2_000_000, 30, 528_400, 528_400],
];

export type PcbInput = {
  category: PcbCategory;
  children: number;
  month: number; // 1–12
  grossSen: number; // Y1: this month's normal remuneration
  epfSen: number; // K1: employee EPF this month
  ytdGrossSen: number; // Y: earlier months this year
  ytdEpfSen: number; // K
  ytdPcbSen: number; // X: PCB already deducted this year
  ytdLpSen?: number; // ΣLP: allowed TP1 deductions from earlier months
  lpSen?: number; // LP1: allowed TP1 deductions this month
  ytdZakatSen?: number; // Z: zakat paid in earlier months
  zakatSen?: number; // zakat this month: taken off the MTD (net MTD)
};

export function pcb(p: PcbInput): number {
  const n = 12 - p.month;
  const K = Math.min(p.ytdEpfSen, EPF_CAP);
  const K1 = Math.min(p.epfSen, EPF_CAP - K);
  const K2 = n ? Math.min(Math.floor((EPF_CAP - K - K1) / n), K1) : 0;
  const reliefs = SELF + (p.category === 2 ? SPOUSE : 0) + (p.category === 1 ? 0 : CHILD * p.children) + (p.ytdLpSen ?? 0) + (p.lpSen ?? 0);
  const P = (p.ytdGrossSen - K) + (p.grossSen - K1) + (p.grossSen - K2) * n - reliefs;
  const row = TABLE.findLast(([m]) => P > m * 100);
  if (!row) return 0; // chargeable income ≤ RM5,000: no tax
  const [m, r, b13, b2] = row;
  const yearTax = Math.floor(((P - m * 100) * r) / 100) + (p.category === 2 ? b2 : b13) * 100;
  const mtd = Math.floor((yearTax - (p.ytdZakatSen ?? 0) - p.ytdPcbSen) / (n + 1)); // spec: keep 2 decimals, drop the rest
  const rounded = Math.ceil(mtd / 5) * 5; // round up to the next 5 sen
  if (rounded < 1000) return 0; // under RM10: employer doesn't deduct
  const net = rounded - (p.zakatSen ?? 0); // net MTD = MTD − zakat for the current month
  return net > 0 ? Math.ceil(net / 5) * 5 : 0;
}
