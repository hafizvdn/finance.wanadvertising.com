"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { advance, claim, leave, payrun, payslip, setting, user } from "./schema";
import { parseRinggit } from "./money";
import { countHalfDays } from "./leave";
import { getHolidaySet } from "./leave-data";
import { ageAt, computePay, monthEnd, type PayInput } from "./payroll";
import { advanceBalances, COMPANY_KEYS } from "./payroll-data";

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
  await getDb().update(user).set({
    position: opt("position"), payType, rateSen: parseRinggit(str(fd, "rate")), citizenship,
    birthDate: isDate(birth) ? birth : null, joinedOn: isDate(joined) ? joined : null,
    icNo: opt("icNo"), epfNo: opt("epfNo"), socsoNo: opt("socsoNo"), taxNo: opt("taxNo"),
    bankName: opt("bankName"), bankAccount: opt("bankAccount"), skbbk: fd.get("skbbk") === "on",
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

function payInput(s: Staff, month: string, edits: Omit<PayInput, "payType" | "rateSen" | "citizenship" | "age" | "skbbk">): PayInput {
  return {
    ...edits, payType: s.payType!, rateSen: s.rateSen!, citizenship: s.citizenship ?? "citizen",
    age: s.birthDate ? ageAt(s.birthDate, month) : 30, skbbk: s.skbbk,
  };
}

export async function startPayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!isMonth(month)) return;
  const db = getDb();
  const start = `${month}-01`, end = monthEnd(month);
  // Cut-off: approved by the end of the wage month, Malaysia time.
  const cutoff = new Date(new Date(`${end}T00:00:00+08:00`).getTime() + 86_400_000);

  const [inserted] = await db.insert(payrun).values({ month }).onConflictDoNothing().returning();
  if (!inserted) redirect(`/admin/payroll/${month}`); // already exists

  const [staff, holidays, balances, unpaid, claims] = await Promise.all([
    db.select().from(user).where(eq(user.banned, false)),
    getHolidaySet(),
    advanceBalances(),
    db.select().from(leave).where(and(eq(leave.type, "unpaid"), eq(leave.status, "approved"), lte(leave.startDate, end), gte(leave.endDate, start))),
    db.select({ id: claim.id, userId: claim.userId, amountSen: claim.amountSen }).from(claim)
      .where(and(eq(claim.status, "approved"), isNull(claim.payMonth), lte(claim.reviewedAt, cutoff))),
  ]);

  const rows = staff.filter((s) => s.payType && s.rateSen).map((s) => {
    // Leave can run across months: count only the days inside this month.
    const unpaidHalfDays = unpaid.filter((l) => l.userId === s.id).reduce((n, l) =>
      n + countHalfDays("unpaid", l.startDate > start ? l.startDate : start, l.endDate < end ? l.endDate : end, l.half, holidays), 0);
    const claimsSen = claims.filter((c) => c.userId === s.id).reduce((n, c) => n + c.amountSen, 0);
    const adv = balances.get(s.id);
    // shortcut: repays the sum of monthly amounts across all advances, capped at the balance; admin can edit.
    const advanceSen = adv && adv.balance > 0 ? Math.min(adv.monthly, adv.balance) : 0;
    const input = payInput(s, month, { workedHalfDays: 0, unpaidHalfDays, absentHalfDays: 0, lateMinutes: 0, claimsSen, advanceSen, pcbSen: 0 });
    return { month, userId: s.id, ...input, ...computePay(input) };
  });
  if (rows.length) await db.insert(payslip).values(rows);
  // Reserve the claims for this month so they aren't counted twice; cleared on restart, paid on finalise.
  const ids = claims.filter((c) => rows.some((r) => r.userId === c.userId)).map((c) => c.id);
  if (ids.length) await db.update(claim).set({ payMonth: month }).where(inArray(claim.id, ids));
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
  const pcbSen = sen(str(fd, "pcb")), advanceSen = sen(str(fd, "advance"));
  if (worked === null || unpaid === null || absent === null || pcbSen === null || advanceSen === null
    || !Number.isInteger(late) || late < 0 || late > 10_000) return;
  // Uses the staff profile as it is now, so fixing a profile then saving the row updates its rates.
  const input = payInput({ ...s, payType: s.payType ?? p.payType, rateSen: s.rateSen ?? p.rateSen }, p.month, {
    workedHalfDays: worked, unpaidHalfDays: unpaid, absentHalfDays: absent, lateMinutes: late,
    claimsSen: p.claimsSen, advanceSen, pcbSen,
  });
  await db.update(payslip).set({ ...input, ...computePay(input) }).where(eq(payslip.id, id));
  revalidatePath(`/admin/payroll/${p.month}`);
}

export async function restartPayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!(await draftMonth(month))) return;
  const db = getDb();
  await db.update(claim).set({ payMonth: null }).where(and(eq(claim.payMonth, month), eq(claim.status, "approved")));
  await db.delete(payrun).where(eq(payrun.month, month)); // payslips cascade
  redirect("/admin/payroll");
}

export async function finalisePayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!(await draftMonth(month))) return;
  const db = getDb();
  await db.update(payrun).set({ status: "final", finalisedAt: new Date() }).where(eq(payrun.month, month));
  await db.update(claim).set({ status: "paid", paidAt: new Date() }).where(and(eq(claim.payMonth, month), eq(claim.status, "approved")));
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
