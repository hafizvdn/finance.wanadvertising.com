"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull, lte, ne } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { advance, claim, payrun, payslip, setting, user } from "./schema";
import { parseRinggit } from "./money";
import { monthEnd } from "./payroll";
import { COMPANY_KEYS, payrollInputs, recalcDraftPayslip } from "./payroll-data";
import { calcPayslip } from "./payslip-calc";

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

export async function startPayrun(fd: FormData) {
  await requireAdmin();
  const month = str(fd, "month");
  if (!isMonth(month)) return;
  const db = getDb();
  const end = monthEnd(month);
  // Cut-off: approved by the end of the wage month, Malaysia time.
  const cutoff = new Date(new Date(`${end}T00:00:00+08:00`).getTime() + 86_400_000);

  const [inputs, claims] = await Promise.all([
    payrollInputs(month),
    db.select({ id: claim.id, userId: claim.userId, amountSen: claim.amountSen }).from(claim)
      .where(and(eq(claim.status, "approved"), isNull(claim.payMonth), lte(claim.reviewedAt, cutoff))),
  ]);

  const rows = inputs.filter(({ staff: s }) => s.payType && s.rateSen).map((i) => ({
    month, userId: i.staff.id,
    ...calcPayslip({
      ...i, staff: { ...i.staff, payType: i.staff.payType!, rateSen: i.staff.rateSen! },
      claimsSen: claims.filter((c) => c.userId === i.staff.id).reduce((n, c) => n + c.amountSen, 0),
    }),
  }));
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
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const worked = halfDays(str(fd, "worked")), unpaid = halfDays(str(fd, "unpaid")), absent = halfDays(str(fd, "absent"));
  const late = Number(str(fd, "late") || 0);
  // PCB left blank = auto-calculate; a typed amount (even 0) overrides it.
  const pcbRaw = str(fd, "pcb"), manualPcb = pcbRaw === "" ? null : sen(pcbRaw), advanceSen = sen(str(fd, "advance"));
  if (worked === null || unpaid === null || absent === null || (pcbRaw !== "" && manualPcb === null) || advanceSen === null
    || !Number.isInteger(late) || late < 0 || late > 10_000) return;
  // OT is taken fresh from the attendance page, so OT confirmed after the run started is paid too.
  const month = await recalcDraftPayslip(id, {
    workedHalfDays: worked, unpaidHalfDays: unpaid, absentHalfDays: absent, lateMinutes: late, advanceSen, pcbSen: manualPcb,
  });
  if (month) revalidatePath(`/admin/payroll/${month}`);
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
