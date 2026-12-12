import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { advance, user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { addAdvance, saveProfile } from "@/lib/payroll-actions";
import { advanceBalances } from "@/lib/payroll-data";

const rm = (sen: number | null) => (sen ? (sen / 100).toFixed(2) : "");

export default async function StaffProfilePage({ params }: PageProps<"/admin/staff/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const db = getDb();
  const [t, [s], advances, balances] = await Promise.all([
    getT(),
    db.select().from(user).where(eq(user.id, id)),
    db.select().from(advance).where(eq(advance.userId, id)).orderBy(desc(advance.givenOn)),
    advanceBalances(),
  ]);
  if (!s) notFound();
  const bal = balances.get(id);
  const field = (name: keyof typeof s, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} defaultValue={(s[name] as string | null) ?? ""} maxLength={100} className="input" {...props} />
    </div>
  );

  return (
    <div className="space-y-4">
      <Link href="/admin/staff" className="text-sm text-stone-500 hover:text-stone-900">← {t.back}</Link>
      <h1 className="text-xl font-bold">{s.name} <span className="text-base font-normal text-stone-500">@{s.username}</span></h1>

      <form action={saveProfile} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{t.payProfile}</h2>
        <input type="hidden" name="userId" value={s.id} />
        {field("position", t.position)}
        <div>
          <label className="label" htmlFor="joinedOn">{t.joinedOn}</label>
          <input id="joinedOn" name="joinedOn" type="date" defaultValue={s.joinedOn ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="payType">{t.payType}</label>
          <select id="payType" name="payType" defaultValue={s.payType ?? ""} className="input">
            <option value="">—</option>
            <option value="monthly">{t.payMonthly}</option>
            <option value="daily">{t.payDaily}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="rate">{t.rate}</label>
          <input id="rate" name="rate" inputMode="decimal" defaultValue={rm(s.rateSen)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="citizenship">{t.citizenship}</label>
          <select id="citizenship" name="citizenship" defaultValue={s.citizenship ?? "citizen"} className="input">
            <option value="citizen">{t.citizen}</option>
            <option value="pr">{t.pr}</option>
            <option value="foreign">{t.foreign}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="birthDate">{t.birthDate}</label>
          <input id="birthDate" name="birthDate" type="date" defaultValue={s.birthDate ?? ""} className="input" />
        </div>
        {field("icNo", t.icNo)}
        {field("epfNo", t.epfNo)}
        {field("socsoNo", t.socsoNo)}
        {field("taxNo", t.taxNo)}
        {field("bankName", t.bankName)}
        {field("bankAccount", t.bankAccount, { inputMode: "numeric" })}
        <label className="flex items-start gap-2 sm:col-span-2">
          <input type="checkbox" name="skbbk" defaultChecked={s.skbbk} className="mt-1" />
          <span>{t.skbbkLabel}<span className="block text-xs text-stone-500">{t.skbbkHint}</span></span>
        </label>
        <button className="btn-primary sm:col-span-2">{t.save}</button>
      </form>

      <section className="card space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">{t.advances}</h2>
          {bal && <span className="text-sm">{t.advanceBalance}: <strong>{formatRM(bal.balance)}</strong></span>}
        </div>
        {advances.length > 0 && (
          <ul className="divide-y divide-stone-100 text-sm">
            {advances.map((a) => (
              <li key={a.id} className="flex justify-between py-2">
                <span>{a.givenOn}{a.note ? ` · ${a.note}` : ""}</span>
                <span className="tabular-nums">{formatRM(a.amountSen)} ({formatRM(a.monthlySen)}/bln)</span>
              </li>
            ))}
          </ul>
        )}
        <form action={addAdvance} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="userId" value={s.id} />
          <div>
            <label className="label" htmlFor="adv-amount">{t.advanceAmount}</label>
            <input id="adv-amount" name="amount" inputMode="decimal" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="adv-monthly">{t.advanceMonthly}</label>
            <input id="adv-monthly" name="monthly" inputMode="decimal" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="adv-date">{t.date}</label>
            <input id="adv-date" name="givenOn" type="date" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="adv-note">{t.note}</label>
            <input id="adv-note" name="note" maxLength={200} className="input" />
          </div>
          <button className="btn-ghost sm:col-span-2">{t.addAdvance}</button>
        </form>
      </section>
    </div>
  );
}
