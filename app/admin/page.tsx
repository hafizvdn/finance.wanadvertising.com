import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { ClaimList, selectClaims } from "../claim-list";
import { claimFilters } from "./filters";

export default async function AdminClaims({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await searchParams;
  // Default view: what needs Mom's action now.
  const { status, month, where } = claimFilters({ status: sp.status ?? "pending", month: sp.month });
  const [t, rows] = await Promise.all([getT(), selectClaims(where)]);
  const qs = (s?: string) => `?${new URLSearchParams({ ...(s ? { status: s } : { status: "all" }), ...(month ? { month } : {}) })}`;
  const tabs = [["pending", t.pending], ["approved", t.approved], ["paid", t.paid], ["rejected", t.rejected], [undefined, t.all]] as const;
  const exportQs = new URLSearchParams({ ...(status ? { status } : {}), ...(month ? { month } : {}) });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.allClaims}</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([s, label]) => (
          <Link key={label} href={qs(s)}
            className={`badge px-3 py-1.5 text-sm ${status === s ? "bg-emerald-700 text-white" : "bg-white border border-stone-300"}`}>
            {label}
          </Link>
        ))}
      </div>
      <form className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="status" value={status ?? "all"} />
        <div>
          <label className="label" htmlFor="month">{t.month}</label>
          <input id="month" name="month" type="month" defaultValue={month} className="input" />
        </div>
        <button className="btn-ghost">OK</button>
        <a href={`/admin/export?${exportQs}`} className="btn-ghost ml-auto">{t.exportCsv}</a>
      </form>
      <ClaimList rows={rows} t={t} showStaff />
    </div>
  );
}
