import Link from "next/link";
import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { payrun } from "@/lib/schema";
import { saveCompany, startPayrun } from "@/lib/payroll-actions";
import { COMPANY_KEYS, getCompany, lastMonth } from "@/lib/payroll-data";

export default async function PayrollPage() {
  await requireAdmin();
  const [t, runs, company] = await Promise.all([
    getT(),
    getDb().select().from(payrun).orderBy(desc(payrun.month)),
    getCompany(),
  ]);
  const labels = { company_name: t.companyName, company_ssm: t.companySsm, company_address: t.companyAddress, company_epf: t.companyEpf, company_socso: t.companySocso };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.payroll}</h1>
      <form action={startPayrun} className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="month">{t.month}</label>
          <input id="month" name="month" type="month" defaultValue={lastMonth()} required className="input" />
        </div>
        <button className="btn-primary">{t.startPayroll}</button>
      </form>
      <div className="card divide-y divide-stone-100 p-0">
        {runs.length === 0 && <p className="px-4 py-3 text-center text-stone-500">{t.noPayroll}</p>}
        {runs.map((r) => (
          <Link key={r.month} href={`/admin/payroll/${r.month}`} className="flex items-center justify-between px-4 py-3 hover:bg-stone-50">
            <span className="font-medium">{r.month}</span>
            <span className={`badge ${r.status === "final" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
              {r.status === "final" ? t.final : t.draft}
            </span>
          </Link>
        ))}
      </div>
      <form action={saveCompany} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{t.company}</h2>
        {COMPANY_KEYS.map((k) => (
          <div key={k} className={k === "company_address" ? "sm:col-span-2" : ""}>
            <label className="label" htmlFor={k}>{labels[k]}</label>
            <input id={k} name={k} defaultValue={company[k]} maxLength={300} className="input" />
          </div>
        ))}
        <button className="btn-ghost sm:col-span-2">{t.save}</button>
      </form>
    </div>
  );
}
