// Malaysian statutory contributions. All money in sen.
// SOCSO / SKBBK / EIS: checked row by row against PERKESO's official PDFs (Dec 2026):
//   perkeso.gov.my/images/lindung/lindung-24-jam/NewContributionRateIncludingSKBBK.pdf
//   perkeso.gov.my/images/dokumen/151124-Rate%20Contribution%20ACT%20800.pdf
// EPF: Third Schedule as published by three independent payroll sites (kwsp.gov.my blocks automated reads).
//   Re-check against KWSP before the first live payroll.

export type Citizenship = "citizen" | "pr" | "foreign";

export type StatutoryInput = {
  wageSen: number; // contributable wages for the month (basic minus unpaid deductions; claims excluded)
  epfWageSen?: number; // EPF wages when they differ: overtime pay is not subject to EPF, but is to SOCSO/EIS. Defaults to wageSen.
  citizenship: Citizenship;
  age: number; // completed years at the end of the wage month
  skbbk: boolean; // Lindung 24 Jam: false only for local staff who opted out
};

export type Statutory = {
  epfEe: number; epfEr: number;
  socsoEe: number; socsoEr: number;
  eisEe: number; eisEr: number;
  skbbkEe: number;
};

const roundUpRinggit = (sen: number) => Math.ceil(sen / 100) * 100;

/** EPF wages are rounded up to the band ceiling: RM20 bands to RM5,000, RM100 bands to RM20,000, exact above. */
function epfBase(wageSen: number) {
  if (wageSen <= 500_000) return Math.ceil(wageSen / 2_000) * 2_000;
  if (wageSen <= 2_000_000) return Math.ceil(wageSen / 10_000) * 10_000;
  return wageSen;
}

export function epf(wageSen: number, citizenship: Citizenship, age: number) {
  if (wageSen <= 1_000 || age >= 75) return { ee: 0, er: 0 };
  // Rates in per-mille so 5.5% stays an integer.
  let ee: number, er: number, base = epfBase(wageSen);
  if (citizenship === "foreign") { ee = 20; er = 20; base = wageSen; }
  else if (age < 60) { ee = 110; er = wageSen <= 500_000 ? 130 : 120; }
  else if (citizenship === "citizen") { ee = 0; er = 40; }
  else { ee = 55; er = wageSen <= 500_000 ? 65 : 60; }
  // shortcut: age 60+ parts assume the same bands as Part A; confirm if any staff is 60+.
  return { ee: roundUpRinggit((base * ee) / 1000), er: roundUpRinggit((base * er) / 1000) };
}

// PERKESO bands below RM500 are irregular, so listed as printed:
// [upper limit, Cat 1 employer, Cat 1 employee, SKBBK employee, Cat 2 employer, EIS each side]
const LOW_BANDS = [
  [3_000, 40, 10, 20, 30, 5],
  [5_000, 70, 20, 30, 50, 10],
  [7_000, 110, 30, 50, 80, 15],
  [10_000, 150, 40, 65, 110, 20],
  [14_000, 210, 60, 90, 150, 25],
  [20_000, 295, 85, 125, 210, 35],
  [30_000, 435, 125, 185, 310, 50],
  [40_000, 615, 175, 265, 440, 70],
  [50_000, 785, 225, 335, 560, 90],
];

/** One PERKESO band row. From RM500 up, bands are RM100 wide and the official table steps regularly. */
export function perkesoBand(wageSen: number) {
  const low = LOW_BANDS.find((b) => wageSen <= b[0]);
  if (low) return { er1: low[1], ee1: low[2], skbbk: low[3], er2: low[4], eis: low[5] };
  const k = Math.min(54, Math.ceil(wageSen / 10_000) - 6); // 0 = RM500.01–600, 54 = RM5,900.01–6,000 (ceiling)
  const pairs = Math.floor(k / 2), odd = k % 2;
  return {
    er1: 965 + 350 * pairs + 170 * odd,
    ee1: 275 + 50 * k,
    skbbk: 415 + 150 * pairs + 70 * odd,
    er2: 690 + 250 * pairs + 120 * odd,
    eis: 110 + 20 * k,
  };
}

export function statutory({ wageSen, epfWageSen = wageSen, citizenship, age, skbbk }: StatutoryInput): Statutory {
  const e = epf(epfWageSen, citizenship, age);
  if (wageSen <= 0) return { epfEe: e.ee, epfEr: e.er, socsoEe: 0, socsoEr: 0, eisEe: 0, eisEr: 0, skbbkEe: 0 };
  const b = perkesoBand(wageSen);
  // Category 2 (employment injury only, employer pays): age 60+ and foreign workers.
  // shortcut: "first covered at 55+" also means Category 2; not modelled, set age accordingly if it ever applies.
  const cat1 = age < 60 && citizenship !== "foreign";
  const eis = citizenship !== "foreign" && age >= 18 && age < 60;
  return {
    epfEe: e.ee, epfEr: e.er,
    socsoEe: cat1 ? b.ee1 : 0, socsoEr: cat1 ? b.er1 : b.er2,
    eisEe: eis ? b.eis : 0, eisEr: eis ? b.eis : 0,
    // shortcut: SKBBK rate is the 0.75% phase (1 Jun 2026 – 31 May 2028); update the table in June 2028.
    skbbkEe: skbbk ? b.skbbk : 0,
  };
}
