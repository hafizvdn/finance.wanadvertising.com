"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { payrun, taxClaim, user } from "./schema";
import { parseRinggit } from "./money";
import { tp1Item } from "./tax";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/** A finalised payroll month is locked, so its PCB (and the TP1 behind it) can't change any more. */
async function monthLocked(month: string) {
  const [run] = await getDb().select({ status: payrun.status }).from(payrun).where(eq(payrun.month, month));
  return run?.status === "final";
}

export async function addTaxClaim(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId"), month = str(fd, "month"), code = str(fd, "code");
  const amountSen = parseRinggit(str(fd, "amount"));
  if (!isMonth(month) || !tp1Item(code) || !amountSen || amountSen <= 0 || (await monthLocked(month))) return;
  const [s] = await getDb().select({ id: user.id }).from(user).where(eq(user.id, userId));
  if (!s) return;
  await getDb().insert(taxClaim).values({ userId, month, code, amountSen, note: str(fd, "note").slice(0, 200) || null });
  revalidatePath(`/admin/tax/${userId}`);
  revalidatePath("/admin/tax");
}

export async function deleteTaxClaim(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const db = getDb();
  const [c] = await db.select().from(taxClaim).where(eq(taxClaim.id, id));
  if (!c || (await monthLocked(c.month))) return;
  await db.delete(taxClaim).where(and(eq(taxClaim.id, id), eq(taxClaim.userId, c.userId)));
  revalidatePath(`/admin/tax/${c.userId}`);
  revalidatePath("/admin/tax");
}
