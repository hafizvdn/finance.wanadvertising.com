"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { setting } from "./schema";
import { DEADLINE_KEY } from "./deadlines";
import { DONE_PREFIX } from "./deadline-data";

/** Admin marks a payroll deadline as done (paid / submitted), which hides its reminder. */
export async function markDeadlineDone(fd: FormData) {
  const me = await requireAdmin();
  const key = String(fd.get("key") ?? "");
  if (!DEADLINE_KEY.test(key)) return;
  await getDb().insert(setting)
    .values({ key: `${DONE_PREFIX}${key}`, value: `${new Date().toISOString()} ${me.id}` })
    .onConflictDoNothing();
  revalidatePath("/");
  revalidatePath("/manage");
}
