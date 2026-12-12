import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { leave, user, type LeaveStatus } from "@/lib/schema";
import { halfDaysToText, LEAVE_TYPES } from "@/lib/leave";
import { getBalances, thisYear } from "@/lib/leave-data";
import { addAdjustment } from "@/lib/leave-actions";
import { LeaveList, selectLeave, typeLabel } from "../../leave/leave-list";

const STATUSES: LeaveStatus[] = ["pending", "approved", "rejected"];

export default async function AdminLeavePage({ searchParams }: PageProps<"/admin/leave">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === (sp.status ?? "pending")); // undefined = all
  const year = Number(sp.year) || thisYear();
  const t = await getT();
  const staff = await getDb().select({ id: user.id, name: user.name, joinedOn: user.joinedOn }).from(user).orderBy(asc(user.name));
  const [rows, balances] = await Promise.all([
    selectLeave(status ? eq(leave.status, status) : undefined),
    Promise.all(staff.map((s) => getBalances(s.id, s.joinedOn, year))),
  ]);
  const tabs = [["pending", t.pending], ["approved", t.approved], ["rejected", t.rejected], ["all", t.all]] as const;
  const cell = (rem: number | null, ent: number | null) => (ent === null ? "—" : `${halfDaysToText(rem!)} / ${halfDaysToText(ent)}`);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-xl font-bold">{t.allLeave}</h1>
        <div className="flex flex-wrap gap-2">
          {tabs.map(([s, label]) => (
            <Link key={s} href={`?status=${s}&year=${year}`}
              className={`badge px-3 py-1.5 text-sm ${(status ?? "all") === s ? "bg-emerald-700 text-white" : "bg-white border border-stone-300"}`}>
              {label}
            </Link>
          ))}
        </div>
        <LeaveList rows={rows} t={t} showStaff />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t.balance} {year}</h2>
          <div className="flex gap-2 text-sm">
            <Link href={`?status=${status ?? "all"}&year=${year - 1}`} className="btn-ghost py-1">← {year - 1}</Link>
            <Link href={`?status=${status ?? "all"}&year=${year + 1}`} className="btn-ghost py-1">{year + 1} →</Link>
          </div>
        </div>
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs text-stone-500">
              <tr>
                <th className="px-3 py-2">{t.name}</th>
                <th className="px-3 py-2">{t.lt_annual}</th>
                <th className="px-3 py-2">{t.lt_sick}</th>
                <th className="px-3 py-2">{t.lt_unpaid}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 tabular-nums">
              {staff.map((s, i) => (
                <tr key={s.id}>
                  <td className="px-3 py-2">{s.name}{!s.joinedOn && <span className="text-amber-700" title={t.joinedMissing}> *</span>}</td>
                  <td className="px-3 py-2">{cell(balances[i].annual.remaining, balances[i].annual.entitled)}</td>
                  <td className="px-3 py-2">{cell(balances[i].sick.remaining, balances[i].sick.entitled)}</td>
                  <td className="px-3 py-2">{halfDaysToText(balances[i].unpaid.taken)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {staff.some((s) => !s.joinedOn) && <p className="text-xs text-amber-700">* {t.joinedMissing}</p>}
      </section>

      <form action={addAdjustment} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{t.adjustment}</h2>
        <input type="hidden" name="year" value={year} />
        <div>
          <label className="label" htmlFor="adj-user">{t.name}</label>
          <select id="adj-user" name="userId" className="input">{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </div>
        <div>
          <label className="label" htmlFor="adj-type">{t.leaveType}</label>
          <select id="adj-type" name="type" className="input">
            {LEAVE_TYPES.filter((x) => x !== "emergency" && x !== "unpaid").map((x) => <option key={x} value={x}>{typeLabel(t, x)}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="adj-days">{t.days} ({year})</label>
          <input id="adj-days" name="days" inputMode="decimal" placeholder={t.adjHint} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="adj-note">{t.note}</label>
          <input id="adj-note" name="note" placeholder="Baki 2026" maxLength={200} className="input" required />
        </div>
        <button className="btn-primary sm:col-span-2">{t.save}</button>
      </form>
    </div>
  );
}
