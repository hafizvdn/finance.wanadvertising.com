"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { requireUser } from "./auth";
import { getDb } from "./db";
import { skyliftSession, user } from "./schema";
import { getT } from "./i18n";
import { checkJobEntry, endMinAt, MAX_JOB_MIN, nowMY } from "./skylift";
import type { FormState } from "./actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const note = (fd: FormData) => str(fd, "note").slice(0, 200) || null;

/** Operators log their own jobs; the admin may log for any operator. Returns who the job is for, or null. */
async function whoFor(fd: FormData) {
  const me = await requireUser();
  const admin = me.role === "admin";
  const asked = str(fd, "userId");
  if (admin && asked && asked !== me.id) {
    const [u] = await getDb().select({ id: user.id }).from(user).where(and(eq(user.id, asked), eq(user.skyliftOperator, true)));
    return u ? { me, userId: u.id } : null;
  }
  return admin || me.skyliftOperator ? { me, userId: me.id } : null;
}

const done = () => { revalidatePath("/skylift"); revalidatePath("/admin/attendance", "layout"); };

/** Mula: start a job now (server clock). One running job per operator. */
export async function startJob(_: FormState, fd: FormData): Promise<FormState> {
  const t = await getT();
  const me = await requireUser();
  if (me.role !== "admin" && !me.skyliftOperator) return { error: t.skyNotOperator };
  const { date, min } = nowMY(new Date());
  const rows = await getDb().insert(skyliftSession)
    .values({ userId: me.id, date, startMin: min, note: note(fd), createdBy: me.id })
    .onConflictDoNothing().returning({ id: skyliftSession.id });
  if (!rows.length) return { error: t.skyAlreadyRunning };
  done();
  return { ok: t.skyStarted };
}

/** Tamat: end the operator's running job now. The admin can end another operator's job (e.g. they forgot). */
export async function finishJob(_: FormState, fd: FormData): Promise<FormState> {
  const t = await getT();
  const who = await whoFor(fd);
  if (!who) return { error: t.skyNotOperator };
  const db = getDb();
  const [job] = await db.select().from(skyliftSession).where(and(eq(skyliftSession.userId, who.userId), isNull(skyliftSession.endMin)));
  if (!job) return { error: t.skyNotRunning };
  const end = Math.max(job.startMin + 1, endMinAt(job.date, new Date())); // under a minute still counts as one
  if (end - job.startMin > MAX_JOB_MIN) return { error: t.skyTooLongRunning };
  const extra = note(fd);
  await db.update(skyliftSession)
    .set({ endMin: end, note: extra ? (job.note ? `${job.note} · ${extra}` : extra) : job.note })
    .where(and(eq(skyliftSession.id, job.id), isNull(skyliftSession.endMin)));
  done();
  return { ok: t.skyFinished };
}

/** A job typed in afterwards (forgot to tap). Marked entered_late so the admin sees it wasn't tapped live. */
export async function addJob(_: FormState, fd: FormData): Promise<FormState> {
  const t = await getT();
  const who = await whoFor(fd);
  if (!who) return { error: t.skyNotOperator };
  const date = str(fd, "date");
  const db = getDb();
  const others = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? await db.select({ a: skyliftSession.startMin, b: skyliftSession.endMin }).from(skyliftSession)
      .where(and(eq(skyliftSession.userId, who.userId), eq(skyliftSession.date, date), isNotNull(skyliftSession.endMin)))
    : [];
  const r = checkJobEntry({ date, start: str(fd, "start"), end: str(fd, "end") }, new Date(), others.map((o) => [o.a, o.b!]));
  if (!r.ok) return { error: t[`skyErr_${r.error}`] };
  await db.insert(skyliftSession).values({ userId: who.userId, ...r.entry, note: note(fd), enteredLate: true, createdBy: who.me.id });
  done();
  return { ok: t.skySaved };
}

/** Delete a wrong entry: the operator's own, or any for the admin. Running jobs too (tapped Mula by mistake). */
export async function deleteJob(fd: FormData) {
  const me = await requireUser();
  const id = Number(str(fd, "id"));
  if (!Number.isInteger(id)) return;
  await getDb().delete(skyliftSession)
    .where(and(eq(skyliftSession.id, id), me.role === "admin" ? undefined : eq(skyliftSession.userId, me.id)));
  done();
}
