"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gte, inArray, isNull, lt, lte, ne, sum } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { advance, claim, leave, payrun, payslip, setting, user, yearTotal } from "./schema";
import { parseRinggit } from "./money";
import { countHalfDays } from "./leave";
import { getHolidaySet } from "./leave-data";
import { ageAt, computePay, dailyRate, monthEnd, type PayInput } from "./payroll";
import { otPaySen } from "./overtime";
import { advanceBalances, COMPANY_KEYS } from "./payroll-data";
import { pcb } from "./pcb";
import { monthAttendance } from "./attendance-data";
import { tp1ForMonth, type Tp1Claim } from "./tax";
import { tp1ByStaff } from "./tax-data";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
/** "2.5" days -> 5 half-days; blank -> 0; invalid -> null */
const halfDays = (s: string) => { const n = Number(s || 0); return Number.isInteger(n * 2) && n >= 0 && n <= 31 ? n * 2 : null; };
/** Ringgit that may be zero/blank. */
const sen = (s: string) => (s === "" || Number(s) === 0 ? 0 : parseRinggit(s));

// --- Staff pay profile ---

export async function saveProfile(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId");
  const opt = (k: string) => str(fd, k).slice(0, 100) || null;
  const payType = fd.get("payType") === "daily" ? "daily" : fd.get("payType") === "monthly" ? "monthly" : null;
  const citizenship = (["citizen", "pr", "foreign"] as const).find((c) => c === fd.get("citizenship")) ?? "citizen";
  const birth = str(fd, "birthDate"), joined = str(fd, "joinedOn");
  const pcbCategory = ([1, 2, 3] as const).find((c) => c === Number(fd.get("pcbCategory"))) ?? 1;
  const kids = Number(str(fd, "children") || 0), children = Number.isInteger(kids) && kids >= 0 && kids <= 20 ? kids : 0;
  // Machine ID must be unique; one already used by another staff is left unchanged rather than failing the whole save.
  const machineId = opt("machineId");
  const [taken] = machineId ? await getDb().select({ id: user.id }).from(user).where(and(eq(user.machineId, machineId), ne(user.id, userId))) : [];
  await getDb().update(user).set({
    ...(taken ? {} : { machineId }),
    position: opt("position"), payType, rateSen: parseRinggit(str(fd, "rate")), citizenship,
    birthDate: isDate(birth) ? birth : null, joinedOn: isDate(joined) ? joined : null,
    icNo: opt("icNo"), epfNo: opt("epfNo"), socsoNo: opt("socsoNo"), taxNo: opt("taxNo"),
    bankName: opt("bankName"), bankAccount: opt("bankAccount"), skbbk: fd.get("skbbk") === "on",
    pcbCategory, children, skyliftOperator: fd.get("skyliftOperator") === "on",
  }).where(eq(user.id, userId));
  revalidatePath(`/admin/staff/${userId}`);
}

export async function addAdvance(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId");
  const amountSen = parseRinggit(str(fd, "amount"));
  const monthlySen = parseRinggit(str(fd, "monthly"));
  const givenOn = str(fd, "givenOn");
  if (!amountSen || !monthlySen || monthlySen > amountSen || !isDate(givenOn)) return;
  await getDb().insert(advance).values({ userId, amountSen, monthlySen, givenOn, note: str(fd, "note").slice(0, 200) || null });
  revalidatePath(`/admin/staff/${userId}`);
}

// --- Monthly run ---

type Staff = typeof user.$inferSelect;
type Ytd = { gross: number; epf: number; pcb: number };

function payInput(s: Staff, month: string, edits: Omit<PayInput, "payType" | "rateSen" | "citizenship" | "age" | "skbbk">): PayInput {
  return {
    ...edits, payType: s.payType!, rateSen: s.rateSen!, citizenship: s.citizenship ?? "citizen",
    age: s.birthDate ? ageAt(s.birthDate, month) : 30, skbbk: s.skbbk,
  };
}

/**
 * Year-to-date totals per staff (PCB's Y, K, X): finalised payslips earlier in the same year,
 * plus admin-entered totals for months run outside the app (year_total).
 */
async function ytdBefore(month: string) {
  const manual = await getDb().select().from(yearTotal).where(eq(yearTotal.year, Number(month.slice(0, 4))));
  const rows = await getDb()
    .select({ userId: payslip.userId, gross: sum(payslip.grossSen), epf: sum(payslip.epfEe), pcb: sum(payslip.pcbSen) })
    .from(payslip).innerJoin(payrun, eq(payrun.month, payslip.month))
    .where(and(eq(payrun.status, "final"), gte(payslip.month, `${month.slice(0, 4)}-01`), lt(payslip.month, month)))
    .groupBy(payslip.userId);
  const ytd = new Map(rows.map((r) => [r.userId, { gross: Number(r.gross), epf: Number(r.epf), pcb: Number(r.pcb) } as Ytd]));
  for (const m of manual) {
    const y = ytd.get(m.userId) ?? { gross: 0, epf: 0, pcb: 0 };
    ytd.set(m.userId, { gross: y.gross + m.grossSen, epf: y.epf + m.epfSen, pcb: y.pcb + m.pcbSen });
  }
  return ytd;
}

type Tp1 = { before: Tp1Claim[]; current: Tp1Claim[] };

/**
 * Works out pay, then PCB from this month's gross and EPF unless the admin typed one (manualSen).
 * TP1 reliefs and zakat (lib/tax.ts) feed PCB's ΣLP, LP1 and Z; EPF for the year is estimated for C11's shared limit.
 */
function payWithPcb(input: PayInput, s: Staff, month: string, ytd: Ytd | undefined, manualSen: number | null, tp1?: Tp1) {
  const first = computePay({ ...input, pcbSen: 0 });
  const m = Number(month.slice(5));
  const epfYear = (ytd?.epf ?? 0) + first.epfEe * (13 - m);
  const pcbSen = manualSen ?? pcb({
    category: s.pcbCategory, children: s.children, month: m,
    grossSen: first.grossSen, epfSen: first.epfEe,
    ytdGrossSen: ytd?.gross ?? 0, ytdEpfSen: ytd?.epf ?? 0, ytdPcbSen: ytd?.pcb ?? 0,
    ...tp1ForMonth(tp1?.before ?? [], tp1?.current ?? [], epfYear),
  });
  const final = { ...input, pcbSen };
  return { ...final, ...computePay(final), pcbManual: manualSen !== null };
}

export async function startPayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!isMonth(month)) return;
  const db = getDb();
  const start = `${month}-01`, end = monthEnd(month);
  // Cut-off: approved by the end of the wage month, Malaysia time.
  const cutoff = new Date(new Date(`${end}T00:00:00+08:00`).getTime() + 86_400_000);

  const [staff, holidays, balances, unpaid, claims, ytd, att, tp1] = await Promise.all([
    db.select().from(user).where(eq(user.banned, false)),
    getHolidaySet(),
    advanceBalances(),
    db.select().from(leave).where(and(eq(leave.type, "unpaid"), eq(leave.status, "approved"), lte(leave.startDate, end), gte(leave.endDate, start))),
    db.select({ id: claim.id, userId: claim.userId, amountSen: claim.amountSen }).from(claim)
      .where(and(eq(claim.status, "approved"), isNull(claim.payMonth), lte(claim.reviewedAt, cutoff))),
    ytdBefore(month),
    monthAttendance(month),
    tp1ByStaff(month),
  ]);

  const rows = staff.filter((s) => s.payType && s.rateSen).map((s) => {
    // Leave can run across months: count only the days inside this month.
    const unpaidHalfDays = unpaid.filter((l) => l.userId === s.id).reduce((n, l) =>
      n + countHalfDays("unpaid", l.startDate > start ? l.startDate : start, l.endDate < end ? l.endDate : end, l.half, holidays), 0);
    const claimsSen = claims.filter((c) => c.userId === s.id).reduce((n, c) => n + c.amountSen, 0);
    const adv = balances.get(s.id);
    // shortcut: repays the sum of monthly amounts across all advances, capped at the balance; admin can edit.
    const advanceSen = adv && adv.balance > 0 ? Math.min(adv.monthly, adv.balance) : 0;
    // From the attendance import when this staff has records; otherwise admin types them in, as before.
    // Absence excludes days on any approved leave, so unpaid leave isn't deducted twice.
    const a = att.get(s.id);
    // Only overtime the admin confirmed on the attendance page is paid.
    const daily = dailyRate(s.payType!, s.rateSen!);
    const otSen = (a?.days ?? []).reduce((n, d) => n + otPaySen(d.otKind, d.ot, daily, s.payType!), 0);
    const input = payInput(s, month, {
      otSen,
      workedHalfDays: a ? a.workedHalfDays + a.paidLeaveHalfDays : 0, unpaidHalfDays, absentHalfDays: a?.absentHalfDays ?? 0, lateMinutes: a?.lateMinutes ?? 0,
      claimsSen, advanceSen, pcbSen: 0,
    });
    return { month, userId: s.id, ...payWithPcb(input, s, month, ytd.get(s.id), null, tp1.get(s.id)) };
  });
  // Reserve the claims for this month so they aren't counted twice; cleared on restart, paid on finalise.
  const ids = claims.filter((c) => rows.some((r) => r.userId === c.userId)).map((c) => c.id);
  // One transaction: a failure part-way never leaves a run without payslips or payslips without reserved claims.
  // The payrun insert doubles as the lock: a second click or a second admin finds the month taken and writes nothing.
  await db.transaction(async (tx) => {
    const [inserted] = await tx.insert(payrun).values({ month }).onConflictDoNothing().returning();
    if (!inserted) return; // already exists
    if (rows.length) await tx.insert(payslip).values(rows);
    if (ids.length) await tx.update(claim).set({ payMonth: month }).where(inArray(claim.id, ids));
  });
  redirect(`/admin/payroll/${month}`);
}

async function draftMonth(month: string) {
  const [run] = await getDb().select().from(payrun).where(eq(payrun.month, month));
  return run?.status === "draft";
}

export async function updatePayslip(fd: FormData) {
  await requireAdmin();
  const db = getDb();
  const id = Number(fd.get("id"));
  const [p] = await db.select().from(payslip).where(eq(payslip.id, id));
  if (!p || !(await draftMonth(p.month))) return;
  const [s] = await db.select().from(user).where(eq(user.id, p.userId));
  const worked = halfDays(str(fd, "worked")), unpaid = halfDays(str(fd, "unpaid")), absent = halfDays(str(fd, "absent"));
  const late = Number(str(fd, "late") || 0);
  // PCB left blank = auto-calculate; a typed amount (even 0) overrides it.
  const pcbRaw = str(fd, "pcb"), manualPcb = pcbRaw === "" ? null : sen(pcbRaw), advanceSen = sen(str(fd, "advance"));
  if (worked === null || unpaid === null || absent === null || (pcbRaw !== "" && manualPcb === null) || advanceSen === null
    || !Number.isInteger(late) || late < 0 || late > 10_000) return;
  // Uses the staff profile as it is now, so fixing a profile then saving the row updates its rates.
  const staff = { ...s, payType: s.payType ?? p.payType, rateSen: s.rateSen ?? p.rateSen };
  const input = payInput(staff, p.month, {
    workedHalfDays: worked, unpaidHalfDays: unpaid, absentHalfDays: absent, lateMinutes: late, otSen: p.otSen,
    claimsSen: p.claimsSen, advanceSen, pcbSen: 0,
  });
  const [ytd, tp1] = await Promise.all([ytdBefore(p.month), tp1ByStaff(p.month)]);
  await db.update(payslip).set(payWithPcb(input, staff, p.month, ytd.get(p.userId), manualPcb, tp1.get(p.userId))).where(eq(payslip.id, id));
  revalidatePath(`/admin/payroll/${p.month}`);
}

export async function restartPayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!(await draftMonth(month))) return;
  await getDb().transaction(async (tx) => {
    await tx.update(claim).set({ payMonth: null }).where(and(eq(claim.payMonth, month), eq(claim.status, "approved")));
    await tx.delete(payrun).where(and(eq(payrun.month, month), eq(payrun.status, "draft"))); // payslips cascade
  });
  redirect("/admin/payroll");
}

export async function finalisePayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!(await draftMonth(month))) return;
  // Both or neither: a final run whose claims are still "approved" could not be fixed, since final runs are locked.
  await getDb().transaction(async (tx) => {
    const [run] = await tx.update(payrun).set({ status: "final", finalisedAt: new Date() })
      .where(and(eq(payrun.month, month), eq(payrun.status, "draft"))).returning();
    if (!run) return; // finalised meanwhile
    await tx.update(claim).set({ status: "paid", paidAt: new Date() }).where(and(eq(claim.payMonth, month), eq(claim.status, "approved")));
  });
  revalidatePath(`/admin/payroll/${month}`);
}

// --- Company details printed on payslips ---

export async function saveCompany(fd: FormData) {
  await requireAdmin();
  const db = getDb();
  for (const key of COMPANY_KEYS) {
    const value = str(fd, key).slice(0, 300);
    await db.insert(setting).values({ key, value }).onConflictDoUpdate({ target: setting.key, set: { value } });
  }
  revalidatePath("/admin/payroll");
}
