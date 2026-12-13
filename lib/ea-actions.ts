"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { user, yearTotal } from "./schema";
import { parseRinggit } from "./money";
import { addTotals, isEmpty } from "./ea";

/** Ringgit that may be blank/zero; null = invalid. */
const sen = (fd: FormData, k: string) => { const s = String(fd.get(k) ?? "").trim(); return s === "" || Number(s) === 0 ? 0 : parseRinggit(s); };

/** Admin types a staff's totals for months not run in the app. All zero = remove the row. */
export async function saveYearTotal(fd: FormData) {
  await requireAdmin();
  const userId = String(fd.get("userId") ?? ""), year = Number(fd.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return;
  const vals = { grossSen: sen(fd, "gross"), epfSen: sen(fd, "epf"), socsoSen: sen(fd, "socso"), eisSen: sen(fd, "eis"), pcbSen: sen(fd, "pcb") };
  if (Object.values(vals).some((v) => v === null)) return;
  const t = addTotals(vals as Record<string, number>);
  const db = getDb();
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));
  if (!u) return;
  if (isEmpty(t)) await db.delete(yearTotal).where(and(eq(yearTotal.userId, userId), eq(yearTotal.year, year)));
  else await db.insert(yearTotal).values({ userId, year, ...t })
    .onConflictDoUpdate({ target: [yearTotal.userId, yearTotal.year], set: t });
  revalidatePath("/admin/ea");
}
