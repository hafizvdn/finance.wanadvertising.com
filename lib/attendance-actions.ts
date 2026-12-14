"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { attendance, setting, user } from "./schema";
import { getT } from "./i18n";
import { parseAttendanceCsv, toMin } from "./attendance";
import { GRACE_KEY } from "./attendance-data";
import type { FormState } from "./actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function importAttendance(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const t = await getT();
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size || file.size > 2_000_000) return { error: t.attNoFile };
  const { rows, errors } = parseAttendanceCsv(await file.text());

  const db = getDb();
  const staff = await db.select({ id: user.id, username: user.username, machineId: user.machineId }).from(user);
  // First column is a username (generic CSV) or a fingerprint machine ID (Card Report, converted in the browser).
  const ids = new Map<string | undefined, string>([
    ...staff.map((s) => [s.username?.toLowerCase(), s.id] as const),
    ...staff.filter((s) => s.machineId).map((s) => [s.machineId!.toLowerCase(), s.id] as const),
  ]);
  const unknown = [...new Set(rows.filter((r) => !ids.has(r.username)).map((r) => r.username))];
  // Last row wins when the file repeats a staff/day.
  const values = [...new Map(rows.filter((r) => ids.has(r.username))
    .map((r) => [`${r.username}|${r.date}`, { userId: ids.get(r.username)!, date: r.date, inMin: r.inMin, outMin: r.outMin }])).values()];

  let saved = 0;
  for (let i = 0; i < values.length; i += 500) {
    const res = await db.insert(attendance).values(values.slice(i, i + 500))
      .onConflictDoUpdate({
        target: [attendance.userId, attendance.date],
        set: { inMin: sql`excluded.in_min`, outMin: sql`excluded.out_min` },
        setWhere: eq(attendance.edited, false), // never overwrite an admin's fix
      }).returning({ d: attendance.date });
    saved += res.length;
  }
  revalidatePath("/admin/attendance");
  const msg = [t.attImported.replace("{n}", String(saved))];
  if (saved < values.length) msg.push(t.attSkippedEdited.replace("{n}", String(values.length - saved)));
  const problems = [
    unknown.length ? t.attUnknown.replace("{list}", unknown.slice(0, 10).join(", ")) : "",
    errors.length ? t.attBadLines.replace("{list}", errors.slice(0, 15).join(", ")) : "",
  ].filter(Boolean);
  return { ok: msg.join(" "), error: problems.join(" ") || undefined };
}

/** Admin fixes one day ("forgot to clock in"). Both times blank = delete the record. */
export async function saveDay(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId"), date = str(fd, "date");
  const inMin = toMin(str(fd, "in")), outMin = toMin(str(fd, "out"));
  if (!isDate(date) || inMin === undefined || outMin === undefined) return;
  const db = getDb();
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));
  if (!u) return;
  if (inMin === null && outMin === null) {
    await db.delete(attendance).where(and(eq(attendance.userId, userId), eq(attendance.date, date)));
  } else {
    await db.insert(attendance).values({ userId, date, inMin, outMin, edited: true })
      .onConflictDoUpdate({ target: [attendance.userId, attendance.date], set: { inMin, outMin, edited: true } });
  }
  revalidatePath("/admin/attendance");
}

/** Admin confirms overtime for one day, in hours ("2.5"); blank or 0 removes it. Only days with a record. */
export async function saveOt(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId"), date = str(fd, "date"), raw = str(fd, "hours");
  const hours = Number(raw || 0);
  if (!isDate(date) || !Number.isInteger(hours * 2) || hours < 0 || hours > 24) return;
  await getDb().update(attendance).set({ otMin: hours ? hours * 60 : null })
    .where(and(eq(attendance.userId, userId), eq(attendance.date, date)));
  revalidatePath("/admin/attendance");
}

export async function setGrace(fd: FormData) {
  await requireAdmin();
  const n = Number(str(fd, "grace"));
  if (!Number.isInteger(n) || n < 0 || n > 120) return;
  await getDb().insert(setting).values({ key: GRACE_KEY, value: String(n) })
    .onConflictDoUpdate({ target: setting.key, set: { value: String(n) } });
  revalidatePath("/admin/attendance");
}
