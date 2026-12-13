import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n";
import { MonthSelect } from "../month-select";
import { ClaimList, selectClaims } from "../claim-list";
import { claimFilters } from "./filters";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default async function AdminClaims({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await searchParams;
  // Default view: what needs Mom's action now.
  const { status, month, where } = claimFilters({ status: sp.status ?? "pending", month: sp.month });
  const [t, lang, rows] = await Promise.all([getT(), getLang(), selectClaims(where)]);
  const qs = (s?: string) => `?${new URLSearchParams({ ...(s ? { status: s } : { status: "all" }), ...(month ? { month } : {}) })}`;
  const tabs = [["pending", t.pending], ["approved", t.approved], ["paid", t.paid], ["rejected", t.rejected], [undefined, t.all]] as const;
  const exportQs = new URLSearchParams({ ...(status ? { status } : {}), ...(month ? { month } : {}) });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.allClaims}</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([s, label]) => (
          <Button key={label} asChild variant={status === s ? "default" : "outline"} className="rounded-full">
            <Link href={qs(s)} aria-current={status === s ? "page" : undefined}>{label}</Link>
          </Button>
        ))}
      </div>
      <form className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="status" value={status ?? "all"} />
        <div>
          <Label className="mb-2" htmlFor="month">{t.month}</Label>
          <MonthSelect id="month" name="month" value={month} lang={lang} empty={t.allMonths} />
        </div>
        <Button variant="outline">OK</Button>
        <Button asChild variant="outline" className="ml-auto"><a href={`/admin/export?${exportQs}`}>{t.exportCsv}</a></Button>
      </form>
      <ClaimList rows={rows} t={t} showStaff />
    </div>
  );
}
