import { Fragment } from "react";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { addTotals, defaultEaYear, ZERO } from "@/lib/ea";
import { yearTotals } from "@/lib/ea-data";
import { saveYearTotal } from "@/lib/ea-actions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Split } from "../../ui";
import { UserAvatar } from "../../avatar";
import { SubmitButton } from "../../submit-button";

const rm = (sen: number) => (sen ? (sen / 100).toFixed(2) : "");

/** Year end: Borang E summary + CP8D export, each staff's EA, and totals for months run outside the app. */
export default async function YearEndPage({ searchParams }: PageProps<"/admin/ea">) {
  await requireAdmin();
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const asked = Number(sp.year);
  const year = Number.isInteger(asked) && asked >= 2000 && asked <= 2100 ? asked : defaultEaYear(today);
  const [t, staff, totals] = await Promise.all([
    getT(),
    getDb().select({ id: user.id, name: user.name, image: user.image, banned: user.banned }).from(user).orderBy(asc(user.name)),
    yearTotals(year),
  ]);
  // Former staff stay listed if they were paid that year.
  const rows = staff.filter((s) => !s.banned || totals.has(s.id));
  const paid = [...totals.values()].filter((x) => x.total.grossSen > 0);
  const sum = addTotals(...paid.map((x) => x.total));
  const fields = [["gross", t.gross, "grossSen"], ["epf", t.eaEpf, "epfSen"], ["socso", t.eaSocso, "socsoSen"], ["eis", t.eaEis, "eisSen"], ["pcb", t.eaPcb, "pcbSen"]] as const;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.yearEnd}</h1>
      <Split aside={
        <Card className="gap-3 px-4 text-base">
          <h2 className="font-semibold">{t.borangE} · {year}</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
            <dt className="text-stone-500">{t.employeesCount}</dt><dd className="text-right tabular-nums">{paid.length}</dd>
            {fields.map(([k, label, key]) => (
              <Fragment key={k}><dt className="text-stone-500">{label}</dt><dd className="text-right tabular-nums">{formatRM(sum[key])}</dd></Fragment>
            ))}
          </dl>
          <Button asChild variant="outline"><a href={`/admin/ea/cp8d?year=${year}`} download>{t.downloadCp8d}</a></Button>
          <p className="text-xs text-stone-500">{t.eaVerify}</p>
        </Card>
      }>
        <Card className="px-4 text-base"><form className="flex flex-wrap items-end gap-3">
          <div>
            <Label className="mb-2" htmlFor="year">{t.year}</Label>
            <Input id="year" name="year" type="number" min={2000} max={2100} defaultValue={year} className="w-32" required />
          </div>
          <Button variant="outline">{t.show}</Button>
        </form></Card>
        <Card className="gap-0 divide-y divide-border py-0 text-base">
          {rows.map((s) => {
            const x = totals.get(s.id);
            const manual = x?.manual ?? ZERO;
            return (
              <div key={s.id} className="space-y-3 px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <UserAvatar user={s} className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{s.name}</span>
                    <span className="block text-sm text-stone-500">
                      {x ? <>{t.gross}: {formatRM(x.total.grossSen)} · {t.eaPcb}: {formatRM(x.total.pcbSen)}</> : t.eaNoData}
                    </span>
                  </span>
                  {x && <Button asChild variant="outline"><Link href={`/payslips/ea/${year}?user=${s.id}`}>{t.borangEa}</Link></Button>}
                </div>
                <details className="rounded-lg border border-stone-200 px-3 py-2" open={!!x?.manual}>
                  <summary className="min-h-11 content-center text-sm font-medium">{t.manualTotals}</summary>
                  <form action={saveYearTotal} className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3 pt-2">
                    <input type="hidden" name="userId" value={s.id} />
                    <input type="hidden" name="year" value={year} />
                    {fields.map(([k, label, key]) => (
                      <div key={k} className="flex flex-col justify-end">
                        {/* Columns follow the card width, not the screen; labels that wrap are bottom-aligned so inputs line up. */}
                        <Label className="mb-2 min-h-8 items-end text-xs" htmlFor={`${k}-${s.id}`}>{label} (RM)</Label>
                        <Input id={`${k}-${s.id}`} name={k} inputMode="decimal" defaultValue={rm(manual[key])} className="tabular-nums" />
                      </div>
                    ))}
                    <SubmitButton variant="outline" className="self-end">{t.save}</SubmitButton>
                    <p className="col-span-full text-xs text-stone-500">{t.manualHint}{x?.manual ? ` ${t.fromPayslips}: ${formatRM(x.fromSlips.grossSen)}.` : ""}</p>
                  </form>
                </details>
              </div>
            );
          })}
        </Card>
      </Split>
    </div>
  );
}
