// Pure income-tax rules (no DB): TP1 reliefs with their yearly limits, the resident tax schedule,
// and a yearly tax estimate per staff. Money in sen.
//
// TP1 items and limits: LHDN Borang TP1 (1/2026), hasil.gov.my bi-tp1-form-2026-1.pdf, section C.
// Zakat is section D1a (a rebate, not a relief). Schedule and rebates: the same 2026 MTD specification
// lib/pcb.ts uses (its Table 1 B values = schedule tax at M minus the RM400 rebates).
//
// shortcut: not modelled — D1b (Umrah levy), disability reliefs (DU/SU), higher child reliefs
// (disabled / studying 18+), C7 and C15's once-every-2/3-years rule (admin checks the dates).

export const SELF_RELIEF = 900_000; // D
export const SPOUSE_RELIEF = 400_000; // S, PCB category 2 only
export const CHILD_RELIEF = 200_000; // Q per qualifying child, categories 2 and 3
export const EPF_RELIEF = 400_000; // mandatory + voluntary EPF together (C11a)
const REBATE = 40_000; // self, and again for a non-working spouse, when chargeable income ≤ RM35,000
const REBATE_LIMIT = 3_500_000;

/** A TP1 item. `group` items share the group's yearly limit; `cap` is the item's own sub-limit. Labels are data, kept here like the guide's prose. */
export type Tp1Item = { code: string; group: string; cap?: number; ms: string; en: string };
export const ZAKAT = "D1a";

// Group limits (sen). C11's RM7,000 includes mandatory EPF, which PCB already counts as K, so only the rest is left for TP1.
export const GROUP_CAP: Record<string, number> = {
  C1: 800_000, C2: 600_000, C3: 700_000, C4: 1_000_000, C5: 250_000, C6: 100_000, C7: 100_000, C8: 300_000,
  C9: 800_000, C10: 400_000, C11: 700_000, C12: 300_000, C13: 400_000, C14: 35_000, C15: 250_000, C16: 700_000, C17: 100_000,
};

export const TP1_ITEMS: Tp1Item[] = [
  { code: "C1a", group: "C1", ms: "Ibu bapa/datuk nenek: rawatan perubatan, keperluan khas, penjaga", en: "Parents/grandparents: medical treatment, special needs, carer" },
  { code: "C1b", group: "C1", ms: "Ibu bapa/datuk nenek: rawatan pergigian", en: "Parents/grandparents: dental treatment" },
  { code: "C1c", group: "C1", cap: 100_000, ms: "Ibu bapa/datuk nenek: pemeriksaan perubatan penuh, vaksin", en: "Parents/grandparents: full medical check-up, vaccination" },
  { code: "C2", group: "C2", ms: "Peralatan sokongan asas OKU", en: "Basic support equipment (disabled)" },
  { code: "C3a", group: "C3", ms: "Yuran pengajian sendiri (selain Sarjana/PhD, bidang tertentu)", en: "Own study fees (below Master's, specified fields)" },
  { code: "C3b", group: "C3", ms: "Yuran pengajian sendiri: Sarjana atau PhD", en: "Own study fees: Master's or doctorate" },
  { code: "C3c", group: "C3", cap: 200_000, ms: "Kursus peningkatan kemahiran / pembangunan diri", en: "Upskilling / self-development course" },
  { code: "C4a", group: "C4", ms: "Penyakit serius: diri/pasangan/anak", en: "Serious illness: self/spouse/child" },
  { code: "C4b", group: "C4", ms: "Rawatan kesuburan: diri/pasangan", en: "Fertility treatment: self/spouse" },
  { code: "C4c", group: "C4", cap: 100_000, ms: "Vaksin: diri/pasangan/anak", en: "Vaccination: self/spouse/child" },
  { code: "C4d", group: "C4", cap: 100_000, ms: "Pemeriksaan/rawatan gigi: diri/pasangan/anak", en: "Dental check-up/treatment: self/spouse/child" },
  { code: "C4e", group: "C4", cap: 100_000, ms: "Pemeriksaan penuh, kesihatan mental, saringan, alat pantau kesihatan", en: "Full check-up, mental health, screening, health monitor" },
  { code: "C4f", group: "C4", cap: 1_000_000, ms: "Anak kurang upaya pembelajaran (18 tahun ke bawah)", en: "Child with learning disability (18 and under)" },
  { code: "C5a", group: "C5", ms: "Gaya hidup: buku, majalah, surat khabar", en: "Lifestyle: books, magazines, newspapers" },
  { code: "C5b", group: "C5", ms: "Gaya hidup: komputer, telefon pintar, tablet", en: "Lifestyle: computer, smartphone, tablet" },
  { code: "C5c", group: "C5", ms: "Gaya hidup: langganan internet (nama sendiri)", en: "Lifestyle: internet subscription (own name)" },
  { code: "C5d", group: "C5", ms: "Gaya hidup: kursus kemahiran", en: "Lifestyle: skills course" },
  { code: "C6", group: "C6", ms: "Sukan: peralatan, sewa fasiliti, yuran pertandingan, gim", en: "Sports: equipment, facility rental, competition fees, gym" },
  { code: "C7", group: "C7", ms: "Peralatan penyusuan susu ibu (anak 2 tahun ke bawah)", en: "Breastfeeding equipment (child 2 and under)" },
  { code: "C8", group: "C8", ms: "Yuran taska/tadika anak 12 tahun ke bawah", en: "Childcare/kindergarten fees, child 12 and under" },
  { code: "C9", group: "C9", ms: "SSPN: simpanan bersih", en: "SSPN: net savings" },
  { code: "C10", group: "C10", ms: "Nafkah kepada bekas isteri", en: "Alimony to former wife" },
  { code: "C11a", group: "C11", ms: "KWSP sukarela (had RM4,000 termasuk KWSP wajib)", en: "Voluntary EPF (RM4,000 limit incl. mandatory EPF)" },
  { code: "C11b", group: "C11", cap: 300_000, ms: "Insurans hayat / takaful keluarga", en: "Life insurance / family takaful" },
  { code: "C12", group: "C12", ms: "PRS / anuiti tertangguh", en: "PRS / deferred annuity" },
  { code: "C13", group: "C13", ms: "Insurans pendidikan dan perubatan", en: "Education and medical insurance" },
  { code: "C14", group: "C14", ms: "Caruman PERKESO (SOCSO + SIP)", en: "PERKESO contributions (SOCSO + EIS)" },
  { code: "C15", group: "C15", ms: "Pengecas EV, mesin kompos sisa makanan, CCTV", en: "EV charger, food-waste composter, CCTV" },
  { code: "C16a", group: "C16", ms: "Faedah pinjaman rumah pertama (rumah ≤ RM500k)", en: "First home loan interest (house ≤ RM500k)" },
  { code: "C16b", group: "C16", cap: 500_000, ms: "Faedah pinjaman rumah pertama (rumah RM500k–750k)", en: "First home loan interest (house RM500k–750k)" },
  { code: "C17", group: "C17", ms: "Tiket tempat pelancongan / program seni dalam negeri", en: "Domestic tourist attraction / arts programme tickets" },
  { code: ZAKAT, group: "D1", ms: "Zakat (bukan potongan gaji)", en: "Zakat (not via salary deduction)" },
];

export const tp1Item = (code: string) => TP1_ITEMS.find((i) => i.code === code);

/** Short names for the relief groups in the yearly breakdown. */
export const GROUP_LABEL: Record<string, { ms: string; en: string }> = {
  C1: { ms: "Perubatan ibu bapa", en: "Parents' medical" }, C2: { ms: "Peralatan OKU", en: "Disability equipment" },
  C3: { ms: "Yuran pengajian", en: "Study fees" }, C4: { ms: "Perubatan diri/keluarga", en: "Medical: self/family" },
  C5: { ms: "Gaya hidup", en: "Lifestyle" }, C6: { ms: "Sukan", en: "Sports" }, C7: { ms: "Peralatan penyusuan", en: "Breastfeeding equipment" },
  C8: { ms: "Taska/tadika", en: "Childcare" }, C9: { ms: "SSPN", en: "SSPN" }, C10: { ms: "Nafkah bekas isteri", en: "Alimony" },
  C11: { ms: "KWSP sukarela / insurans hayat", en: "Voluntary EPF / life insurance" }, C12: { ms: "PRS / anuiti", en: "PRS / annuity" },
  C13: { ms: "Insurans pendidikan/perubatan", en: "Education/medical insurance" }, C14: { ms: "PERKESO", en: "PERKESO" },
  C15: { ms: "EV / kompos / CCTV", en: "EV / composter / CCTV" }, C16: { ms: "Faedah pinjaman rumah", en: "Home loan interest" },
  C17: { ms: "Pelancongan dalam negeri", en: "Domestic tourism" },
};

export type Tp1Claim = { code: string; amountSen: number };

/**
 * Allowed TP1 relief (LP) for a set of claims, after item sub-limits and group limits. Zakat is left out.
 * `epfUsedSen`: mandatory EPF already counted for the year (PCB's K), which shares C11's limits.
 */
export function allowedRelief(claims: Tp1Claim[], epfUsedSen = 0): number {
  const epf = Math.min(epfUsedSen, EPF_RELIEF);
  const byItem = new Map<string, number>();
  for (const c of claims) if (c.code !== ZAKAT && tp1Item(c.code)) byItem.set(c.code, (byItem.get(c.code) ?? 0) + c.amountSen);
  const byGroup = new Map<string, number>();
  for (const [code, sen] of byItem) {
    const item = tp1Item(code)!;
    const cap = code === "C11a" ? EPF_RELIEF - epf : item.cap ?? Infinity;
    byGroup.set(item.group, (byGroup.get(item.group) ?? 0) + Math.min(sen, cap));
  }
  let total = 0;
  for (const [group, sen] of byGroup) total += Math.min(sen, GROUP_CAP[group] - (group === "C11" ? epf : 0));
  return total;
}

/** Relief per group, for showing the breakdown. Same limits as allowedRelief. */
export function reliefByGroup(claims: Tp1Claim[], epfUsedSen = 0) {
  const groups = [...new Set(claims.filter((c) => c.code !== ZAKAT).map((c) => tp1Item(c.code)?.group).filter(Boolean))] as string[];
  return groups.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
    .map((g) => ({ group: g, sen: allowedRelief(claims.filter((c) => tp1Item(c.code)?.group === g), epfUsedSen) }));
}

/** PCB inputs from TP1 claims: ΣLP and Z from earlier months, LP1 and this month's zakat. Limits apply to the running total. */
export function tp1ForMonth(before: Tp1Claim[], current: Tp1Claim[], epfUsedSen = 0) {
  const ytdLpSen = allowedRelief(before, epfUsedSen);
  const lpSen = allowedRelief([...before, ...current], epfUsedSen) - ytdLpSen;
  const zakat = (cs: Tp1Claim[]) => cs.filter((c) => c.code === ZAKAT).reduce((n, c) => n + c.amountSen, 0);
  return { ytdLpSen, lpSen, ytdZakatSen: zakat(before), zakatSen: zakat(current) };
}

// Resident schedule: [from, rate %, tax on the amount up to `from`], ringgit.
const SCHEDULE: [number, number, number][] = [
  [0, 0, 0], [5_000, 1, 0], [20_000, 3, 150], [35_000, 6, 600], [50_000, 11, 1_500], [70_000, 19, 3_700],
  [100_000, 25, 9_400], [400_000, 26, 84_400], [600_000, 28, 136_400], [2_000_000, 30, 528_400],
];

/** Tax on chargeable income before rebates, truncated to the sen. */
export function scheduleTax(chargeableSen: number): number {
  const [from, rate, base] = SCHEDULE.findLast(([f]) => chargeableSen > f * 100) ?? SCHEDULE[0];
  return Math.floor(((chargeableSen - from * 100) * rate) / 100) + base * 100;
}

/** Self rebate, plus the spouse rebate for category 2, when chargeable income ≤ RM35,000. */
export const rebate = (chargeableSen: number, category: 1 | 2 | 3) =>
  chargeableSen <= REBATE_LIMIT ? REBATE * (category === 2 ? 2 : 1) : 0;

export type YearInput = {
  category: 1 | 2 | 3;
  children: number;
  grossSen: number; // whole year (actual + expected)
  epfSen: number; // employee EPF, whole year
  perkesoSen: number; // employee SOCSO + EIS (+ SKBBK), whole year
  claims: Tp1Claim[]; // TP1 for the year, zakat included
  pcbPaidSen: number; // PCB deducted (and expected) for the year
};

/** Yearly tax estimate for a resident employee with employment income only. */
export function estimateYear(y: YearInput) {
  const epfRelief = Math.min(y.epfSen, EPF_RELIEF);
  const spouse = y.category === 2 ? SPOUSE_RELIEF : 0;
  const kids = y.category === 1 ? 0 : CHILD_RELIEF * y.children;
  // PERKESO: what TP1 claimed, or the payslips' own contributions if more (both up to RM350).
  const c14 = y.claims.filter((c) => c.code === "C14").reduce((n, c) => n + c.amountSen, 0);
  const claims = [...y.claims.filter((c) => c.code !== "C14"), { code: "C14", amountSen: Math.max(c14, y.perkesoSen) }];
  const groups = reliefByGroup(claims, y.epfSen);
  const tp1 = groups.reduce((n, g) => n + g.sen, 0);
  const reliefs = SELF_RELIEF + spouse + kids + epfRelief + tp1;
  const chargeableSen = Math.max(0, y.grossSen - reliefs);
  const taxSen = scheduleTax(chargeableSen);
  const rebateSen = Math.min(taxSen, rebate(chargeableSen, y.category));
  const zakat = y.claims.filter((c) => c.code === ZAKAT).reduce((n, c) => n + c.amountSen, 0);
  const zakatSen = Math.min(taxSen - rebateSen, zakat); // zakat rebate can't go below zero tax
  const finalTaxSen = taxSen - rebateSen - zakatSen;
  return {
    epfRelief, spouse, kids, groups, reliefs, chargeableSen, taxSen, rebateSen, zakatSen, finalTaxSen,
    balanceSen: finalTaxSen - y.pcbPaidSen, // > 0: still owed at e-filing; < 0: refund
  };
}
