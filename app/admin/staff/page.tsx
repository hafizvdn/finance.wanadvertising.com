import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { user } from "@/lib/schema";
import { resetPassword, toggleStaff } from "@/lib/actions";
import { setJoinedOn } from "@/lib/leave-actions";
import { StaffForm } from "./staff-form";

export default async function StaffPage() {
  const me = await requireAdmin();
  const [t, staff] = await Promise.all([
    getT(),
    getDb().select().from(user).orderBy(asc(user.name)),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.staff}</h1>
      <div className="card divide-y divide-stone-100 p-0">
        {staff.map((s) => (
          <div key={s.id} className="space-y-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="font-medium">{s.name}</span>
              <span className="text-sm text-stone-500">@{s.username}</span>
              {s.role === "admin" && <span className="badge bg-sky-100 text-sky-800">{t.roleAdmin}</span>}
              {s.banned && <span className="badge bg-stone-200 text-stone-600">{t.disabled}</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              <form action={setJoinedOn} className="flex gap-2">
                <input type="hidden" name="userId" value={s.id} />
                <input name="joinedOn" type="date" defaultValue={s.joinedOn ?? ""} aria-label={`${t.joinedOn}: ${s.name}`}
                  title={t.joinedOn} className="input w-40 py-1.5 text-sm" />
                <button className="btn-ghost py-1.5">{t.joinedOn}</button>
              </form>
              <form action={resetPassword} className="flex gap-2">
                <input type="hidden" name="userId" value={s.id} />
                <input name="password" type="password" minLength={8} required placeholder={t.newPassword}
                  aria-label={`${t.resetPassword}: ${s.name}`} className="input w-48 py-1.5 text-sm" autoComplete="new-password" />
                <button className="btn-ghost py-1.5">{t.resetPassword}</button>
              </form>
              {s.id !== me.id && (
                <form action={toggleStaff}>
                  <input type="hidden" name="userId" value={s.id} />
                  <input type="hidden" name="banned" value={String(!!s.banned)} />
                  <button className={s.banned ? "btn-ghost py-1.5" : "btn-danger py-1.5"}>{s.banned ? t.enable : t.disable}</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <h2 className="mb-3 font-semibold">{t.addStaff}</h2>
        <StaffForm t={t} />
      </div>
    </div>
  );
}
