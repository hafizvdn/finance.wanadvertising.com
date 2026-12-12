"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { requireAdmin, requireUser } from "./auth";
import { getDb } from "./db";
import { leave, leaveAdjustment, publicHoliday, setting, user } from "./schema";
import { getT } from "./i18n";
import { bucket, hasFile, putFile, validFile } from "./files";
import { countHalfDays, LEAVE_TYPES, NEEDS_DOC, type LeaveType } from "./leave";
import { CARRY_KEY, getBalances, getHolidaySet } from "./leave-data";
import type { FormState } from "./actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function applyLeave(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const t = await getT();
  const db = getDb();

  const type = LEAVE_TYPES.find((x) => x === fd.get("type"));
  const start = str(fd, "start");
  const end = str(fd, "end") || start;
  const half = start === end && (fd.get("half") === "am" || fd.get("half") === "pm") ? (fd.get("half") as "am" | "pm") : null;
  const reason = str(fd, "reason").slice(0, 500);
  const file = fd.get("doc");

  if (!type || !isDate(start) || !isDate(end) || !reason || end < start) return { error: t.errRequired };
  if (start.slice(0, 4) !== end.slice(0, 4)) return { error: t.errCrossYear };
  if (NEEDS_DOC.includes(type) && !hasFile(file)) return { error: t.errDoc };
  if (hasFile(file) && !validFile(file)) return { error: t.errFile };

  const halfDays = countHalfDays(type, start, end, half, await getHolidaySet());
  if (!halfDays) return { error: t.errZeroDays };

  const [overlap] = await db.select({ id: leave.id }).from(leave).where(and(
    eq(leave.userId, me.id), inArray(leave.status, ["pending", "approved"]),
    lte(leave.startDate, end), gte(leave.endDate, start),
  ));
  if (overlap) return { error: t.errOverlap };

  const [{ joinedOn }] = await db.select({ joinedOn: user.joinedOn }).from(user).where(eq(user.id, me.id));
  const b = await getBalances(me.id, joinedOn, Number(start.slice(0, 4)));
  const bal = type === "emergency" ? b.annual : b[type]; // emergency draws on annual
  // Pending requests count too, so two requests can't both spend the same days.
  if (bal.remaining !== null && bal.remaining - bal.pending - halfDays < 0) return { error: t.errBalance };

  const docKey = hasFile(file) ? await putFile("mc", me.id, file) : null;
  const [row] = await db.insert(leave).values({
    userId: me.id, type, startDate: start, endDate: end, half, halfDays, reason,
    docKey, docType: hasFile(file) ? file.type : null,
  }).returning({ id: leave.id });
  redirect(`/leave/${row.id}?new=1`);
}

export async function cancelLeave(fd: FormData) {
  const me = await requireUser();
  const id = Number(fd.get("id"));
  const db = getDb();
  const [l] = await db.select().from(leave)
    .where(and(eq(leave.id, id), eq(leave.userId, me.id), eq(leave.status, "pending")));
  if (!l) redirect("/leave");
  await db.delete(leave).where(eq(leave.id, id));
  if (l.docKey) await bucket().delete(l.docKey);
  redirect("/leave");
}

export async function reviewLeave(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const status = fd.get("action") === "approve" ? "approved" : fd.get("action") === "reject" ? "rejected" : null;
  if (!status) return;
  await getDb().update(leave)
    .set({ status, reviewNote: str(fd, "note").slice(0, 500) || null, reviewedAt: new Date() })
    .where(and(eq(leave.id, id), eq(leave.status, "pending")));
  revalidatePath(`/leave/${id}`);
}

// --- Admin settings ---

export async function setJoinedOn(fd: FormData) {
  await requireAdmin();
  const d = str(fd, "joinedOn");
  await getDb().update(user).set({ joinedOn: isDate(d) ? d : null }).where(eq(user.id, str(fd, "userId")));
  revalidatePath("/admin/staff");
}

export async function addAdjustment(fd: FormData) {
  await requireAdmin();
  const type = LEAVE_TYPES.find((x) => x === fd.get("type")) as LeaveType | undefined;
  const days = Number(str(fd, "days"));
  const year = Number(fd.get("year"));
  const note = str(fd, "note").slice(0, 200);
  // Whole or half days only, e.g. 3, -1, 0.5
  if (!type || !note || !Number.isInteger(days * 2) || days === 0 || !(year >= 2000 && year <= 2100)) return;
  await getDb().insert(leaveAdjustment).values({ userId: str(fd, "userId"), year, type, halfDays: days * 2, note });
  revalidatePath("/admin/leave");
}

export async function addHoliday(fd: FormData) {
  await requireAdmin();
  const date = str(fd, "date");
  const name = str(fd, "name").slice(0, 100);
  if (!isDate(date) || !name) return;
  await getDb().insert(publicHoliday).values({ date, name }).onConflictDoUpdate({ target: publicHoliday.date, set: { name } });
  revalidatePath("/admin/holidays");
}

export async function removeHoliday(fd: FormData) {
  await requireAdmin();
  await getDb().delete(publicHoliday).where(eq(publicHoliday.date, str(fd, "date")));
  revalidatePath("/admin/holidays");
}

export async function setCarryMax(fd: FormData) {
  await requireAdmin();
  const n = Number(str(fd, "days"));
  if (!Number.isInteger(n) || n < 0 || n > 60) return;
  await getDb().insert(setting).values({ key: CARRY_KEY, value: String(n) })
    .onConflictDoUpdate({ target: setting.key, set: { value: String(n) } });
  revalidatePath("/admin/holidays");
}
