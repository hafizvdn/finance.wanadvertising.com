"use server";

import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, count, eq, gte, lt } from "drizzle-orm";
import { getAuth, requireAdmin, requireUser } from "./auth";
import { getDb } from "./db";
import { claim, claimCategory, loginFailure, setting, user } from "./schema";
import { clientIp, isLocked, userKey, WINDOW_MS } from "./login-limit";
import { parseRinggit } from "./money";
import { getT, THEMES } from "./i18n";
import { bucket, hasFile, putFile, validFile } from "./files";
import { cleanWhatsapp } from "./whatsapp";
import { WA_KEY } from "./whatsapp-data";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// --- Session ---

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const h = await headers();
  const db = getDb();
  const username = str(fd, "username").toLowerCase();
  const ip = clientIp(h), uKey = userKey(ip, username);
  const since = new Date(Date.now() - WINDOW_MS);
  const [[u], [i]] = await Promise.all([
    db.select({ n: count() }).from(loginFailure).where(and(eq(loginFailure.key, uKey), gte(loginFailure.at, since))),
    db.select({ n: count() }).from(loginFailure).where(and(eq(loginFailure.key, ip), gte(loginFailure.at, since))),
  ]);
  // Checked before Better Auth runs, so a locked caller learns nothing about the password.
  if (isLocked({ user: u.n, ip: i.n })) return { error: (await getT()).loginLocked };
  try {
    await getAuth().api.signInUsername({ body: { username, password: String(fd.get("password") ?? "") }, headers: h });
  } catch {
    await db.insert(loginFailure).values([{ key: uKey }, { key: ip }]);
    // Housekeeping: nothing older than a day is ever needed.
    await db.delete(loginFailure).where(lt(loginFailure.at, new Date(Date.now() - 86_400_000)));
    return { error: (await getT()).loginFailed };
  }
  await db.delete(loginFailure).where(eq(loginFailure.key, uKey));
  redirect("/");
}

export async function logout() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/login");
}

export async function setLang(fd: FormData) {
  (await cookies()).set("lang", fd.get("lang") === "en" ? "en" : "ms", { maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

export async function setTheme(fd: FormData) {
  const v = THEMES.find((x) => x === fd.get("theme")) ?? "light";
  (await cookies()).set("theme", v, { maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

// --- Claims ---

export async function createClaim(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const t = await getT();
  const db = getDb();

  const categoryId = Number(fd.get("categoryId"));
  const amountSen = parseRinggit(str(fd, "amount"));
  const spentOn = str(fd, "spentOn");
  const description = str(fd, "description");
  const file = fd.get("receipt");

  if (!categoryId || !description || !/^\d{4}-\d{2}-\d{2}$/.test(spentOn)) return { error: t.errRequired };
  if (!amountSen) return { error: t.errAmount };
  const [cat] = await db.select().from(claimCategory)
    .where(and(eq(claimCategory.id, categoryId), eq(claimCategory.active, true)));
  if (!cat) return { error: t.errRequired };

  if (!hasFile(file) && cat.receiptRequired) return { error: t.errReceipt };
  if (hasFile(file) && !(await validFile(file))) return { error: t.errFile };
  const receiptKey = hasFile(file) ? await putFile("receipts", me.id, file) : null;

  const [row] = await db.insert(claim).values({
    userId: me.id, categoryId, amountSen, spentOn, description: description.slice(0, 500),
    receiptKey, receiptType: hasFile(file) ? file.type : null,
  }).returning({ id: claim.id });

  redirect(`/claims/${row.id}?new=1`);
}

export async function cancelClaim(fd: FormData) {
  const me = await requireUser();
  const id = Number(fd.get("id"));
  const db = getDb();
  const [c] = await db.select().from(claim)
    .where(and(eq(claim.id, id), eq(claim.userId, me.id), eq(claim.status, "pending")));
  if (!c) redirect("/");
  await db.delete(claim).where(eq(claim.id, id));
  if (c.receiptKey) await bucket().delete(c.receiptKey);
  redirect("/");
}

export async function reviewClaim(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const action = fd.get("action");
  const note = str(fd, "note").slice(0, 500) || null;
  const db = getDb();
  const now = new Date();

  // Only valid transitions: pending -> approved/rejected, approved -> paid.
  if (action === "approve") {
    await db.update(claim).set({ status: "approved", reviewNote: note, reviewedAt: now })
      .where(and(eq(claim.id, id), eq(claim.status, "pending")));
  } else if (action === "reject") {
    await db.update(claim).set({ status: "rejected", reviewNote: note, reviewedAt: now })
      .where(and(eq(claim.id, id), eq(claim.status, "pending")));
  } else if (action === "paid") {
    await db.update(claim).set({ status: "paid", paidAt: now })
      .where(and(eq(claim.id, id), eq(claim.status, "approved")));
  }
  revalidatePath(`/claims/${id}`);
}

// --- Staff (admin) ---

export async function createStaff(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const t = await getT();
  const username = str(fd, "username").toLowerCase();
  const name = str(fd, "name");
  const password = String(fd.get("password") ?? "");
  const role = fd.get("role") === "admin" ? "admin" : "user";

  if (!name || !/^[a-z0-9._]{3,30}$/.test(username) || password.length < 8) return { error: t.errRequired };
  const [exists] = await getDb().select({ id: user.id }).from(user).where(eq(user.username, username));
  if (exists) return { error: t.errUserExists };

  await getAuth().api.createUser({
    body: { email: `${username}@staff.local`, password, name, role, data: { username } },
    headers: await headers(),
  });
  revalidatePath("/admin/staff");
  return { ok: t.saved };
}

export async function resetPassword(fd: FormData) {
  await requireAdmin();
  const newPassword = String(fd.get("password") ?? "");
  if (newPassword.length < 8) return;
  const userId = str(fd, "userId"), h = await headers();
  await getAuth().api.setUserPassword({ body: { userId, newPassword }, headers: h });
  // A reset usually means the old password leaked: sign that person out everywhere.
  await getAuth().api.revokeUserSessions({ body: { userId }, headers: h });
  revalidatePath("/admin/staff");
}

export async function toggleStaff(fd: FormData) {
  const me = await requireAdmin();
  const userId = str(fd, "userId");
  if (userId === me.id) return; // never lock yourself out
  const api = getAuth().api;
  const h = await headers();
  if (fd.get("banned") === "true") await api.unbanUser({ body: { userId }, headers: h });
  else await api.banUser({ body: { userId, banReason: "disabled by admin" }, headers: h });
  revalidatePath("/admin/staff");
}

// --- Categories (admin) ---

export async function addCategory(fd: FormData) {
  await requireAdmin();
  const name = str(fd, "name").slice(0, 50);
  if (!name) return;
  await getDb().insert(claimCategory)
    .values({ name, receiptRequired: fd.get("receiptRequired") === "on" })
    .onConflictDoNothing();
  revalidatePath("/admin/categories");
}

export async function toggleCategory(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const field = fd.get("field") === "receiptRequired" ? "receiptRequired" : "active";
  const value = fd.get("value") === "true";
  await getDb().update(claimCategory).set({ [field]: !value }).where(eq(claimCategory.id, id));
  revalidatePath("/admin/categories");
}

/** Approver's WhatsApp number for the "notify" buttons on claims and leave. Blank clears it (the ADMIN_WHATSAPP secret is then used, if set). */
export async function saveWhatsapp(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const t = await getT();
  const raw = str(fd, "whatsapp");
  const db = getDb();
  if (raw === "") {
    await db.delete(setting).where(eq(setting.key, WA_KEY));
  } else {
    const value = cleanWhatsapp(raw);
    if (!value) return { error: t.whatsappInvalid };
    await db.insert(setting).values({ key: WA_KEY, value }).onConflictDoUpdate({ target: setting.key, set: { value } });
  }
  revalidatePath("/manage");
  return { ok: t.saved };
}

/** Profile picture: staff set their own; admins can set anyone's. Images only; "remove" clears it. */
export async function setAvatar(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const t = await getT();
  const userId = String(fd.get("userId") || me.id);
  if (userId !== me.id && me.role !== "admin") notFound();
  const db = getDb();
  const [u] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
  if (!u) notFound();
  const file = fd.get("photo");
  const remove = fd.get("remove") === "1";
  if (!remove && (!hasFile(file) || !file.type.startsWith("image/") || !(await validFile(file)))) return { error: t.errPhoto };
  const image = remove ? null : await putFile("avatars", userId, file as File);
  await db.update(user).set({ image }).where(eq(user.id, userId));
  if (u.image) await bucket().delete(u.image);
  revalidatePath("/", "layout");
  return { ok: remove ? t.photoRemoved : t.photoSaved };
}
