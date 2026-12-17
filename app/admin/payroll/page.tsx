import Link from "next/link";
import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLang, getT } from "@/lib/i18n";
import { MonthSelect } from "../../month-select";
import { payrun } from "@/lib/schema";
import { saveCompany, startPayrun } from "@/lib/payroll-actions";
import { COMPANY_KEYS, getCompany, lastMonth } from "@/lib/payroll-data";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Split } from "../../ui";
import { SubmitButton } from "../../submit-button";

export default async function PayrollPage() {
  await requireAdmin();
  const [t, lang, runs, company] = await Promise.all([
    getT(),
    getLang(),
    getDb().select().from(payrun).orderBy(desc(payrun.month)),
    getCompany(),
  ]);
  const labels = { company_name: t.companyName, company_ssm: t.companySsm, company_address: t.companyAddress, company_epf: t.companyEpf, company_socso: t.companySocso, company_e_no: t.companyENo, company_signer: t.companySigner, company_signer_position: t.companySignerPos };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.payroll}</h1>
      <Split aside={
      <Card className="px-4 text-base"><form action={saveCompany} className="grid gap-3 @sm:grid-cols-2">
        <h2 className="font-semibold @sm:col-span-2">{t.company}</h2>
        {COMPANY_KEYS.map((k) => (
          <div key={k} className={k === "company_address" ? "@sm:col-span-2" : ""}>
            <Label className="mb-2" htmlFor={k}>{labels[k]}</Label>
            <Input id={k} name={k} defaultValue={company[k]} maxLength={300} />
          </div>
        ))}
        <SubmitButton variant="outline" className="@sm:col-span-2">{t.save}</SubmitButton>
      </form></Card>
      }>
      <Card className="px-4 text-base"><form action={startPayrun} className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-2" htmlFor="month">{t.month}</Label>
          <MonthSelect id="month" name="month" value={lastMonth()} lang={lang} required />
        </div>
        <SubmitButton>{t.startPayroll}</SubmitButton>
      </form></Card>
      <Card className="py-0 text-base gap-0 divide-y divide-border">
        {runs.length === 0 && <p className="px-4 py-3 text-center text-stone-500">{t.noPayroll}</p>}
        {runs.map((r) => (
          <Link key={r.month} href={`/admin/payroll/${r.month}`} className="row-link justify-between">
            <span className="font-medium">{r.month}</span>
            <Badge className={r.status === "final" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}>
              {r.status === "final" ? t.final : t.draft}
            </Badge>
          </Link>
        ))}
      </Card>
      </Split>
    </div>
  );
}
