import { Fragment } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLang, getT } from "@/lib/i18n";
import { payrun, user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { GROUP_LABEL, SELF_RELIEF, TP1_ITEMS, tp1Item } from "@/lib/tax";
import { yearEstimates } from "@/lib/tax-data";
import { addTaxClaim, deleteTaxClaim } from "@/lib/tax-actions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { BackLink, Split } from "../../../ui";
import { FormSelect } from "../../../form-select";
import { MonthSelect, monthLabel } from "../../../month-select";
import { SubmitButton } from "../../../submit-button";

/** One staff's TP1 claims for a year, and how their yearly tax works out against PCB. */
export default async function StaffTaxPage({ params, searchParams }: PageProps<"/admin/tax/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const asked = Number(sp.year);
  const year = Number.isInteger(asked) && asked >= 2000 && asked <= 2100 ? asked : Number(today.slice(0, 4));
  const db = getDb();
  const [t, lang, [s], est, finals] = await Promise.all([
    getT(),
    getLang(),
    db.select({ id: user.id, name: user.name, pcbCategory: user.pcbCategory, children: user.children }).from(user).where(eq(user.id, id)),
    yearEstimates(year, today, id),
    db.select({ month: payrun.month }).from(payrun).where(eq(payrun.status, "final")),
  ]);
  if (!s) notFound();
  const x = est.get(id);
  const locked = new Set(finals.map((f) => f.month));
  const e = x?.estimate;
  const thisMonth = today.slice(0, 7);
  const defMonth = year === Number(today.slice(0, 4)) ? thisMonth : `${year}-01`;

  const line = (label: string, sen: number, minus = false, strong = false) => (
    <Fragment key={label}>
      <dt className={strong ? "font-semibold" : "text-stone-500"}>{label}</dt>
      <dd className={`text-right tabular-nums ${strong ? "font-semibold" : ""}`}>{minus && sen ? "− " : ""}{formatRM(sen)}</dd>
    </Fragment>
  );

  return (
    <div className="space-y-4">
      <BackLink href={`/admin/tax?year=${year}`} label={t.back} />
      <h1 className="text-xl font-bold">{s.name} <span className="text-base font-normal text-stone-500">· {t.taxTitle} {year}</span></h1>

      <Split aside={
        <Card className="gap-3 px-4 text-base">
          <h2 className="font-semibold">{t.taxAddClaim}</h2>
          <form action={addTaxClaim} className="grid gap-3">
            <input type="hidden" name="userId" value={s.id} />
            <div>
              <Label className="mb-2" htmlFor="month">{t.taxMonth}</Label>
              <MonthSelect id="month" name="month" value={defMonth} lang={lang} back={18} ahead={12} />
            </div>
            <div>
              <Label className="mb-2" htmlFor="code">{t.taxItem}</Label>
              <FormSelect id="code" name="code" className="w-full"
                options={TP1_ITEMS.map((i) => ({ value: i.code, label: `${i.code} · ${i[lang]}` }))} />
            </div>
            <div>
              <Label className="mb-2" htmlFor="amount">{t.amount}</Label>
              <Input id="amount" name="amount" inputMode="decimal" required />
            </div>
            <div>
              <Label className="mb-2" htmlFor="note">{t.note}</Label>
              <Input id="note" name="note" maxLength={200} />
            </div>
            <SubmitButton variant="outline">{t.taxAddClaim}</SubmitButton>
          </form>
          <p className="text-xs text-stone-500">{t.taxMonthHint}</p>
          <p className="text-xs text-stone-500">{t.taxLimitHint}</p>
        </Card>
      }>
        <Card className="gap-3 px-4 text-base">
          <h2 className="font-semibold">{t.taxEstimate}</h2>
          {e && x ? (
            <>
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                {line(t.taxGross, x.grossSen)}
                {line(t.taxSelf, SELF_RELIEF, true)}
                {e.spouse > 0 && line(t.taxSpouse, e.spouse, true)}
                {e.kids > 0 && line(`${t.taxChildren} (${s.children})`, e.kids, true)}
                {line(t.taxEpfRelief, e.epfRelief, true)}
                {e.groups.filter((g) => g.sen > 0).map((g) => line(`${g.group} · ${GROUP_LABEL[g.group]?.[lang] ?? g.group}`, g.sen, true))}
                {line(t.taxChargeable, e.chargeableSen, false, true)}
                {line(t.taxAtRates, e.taxSen)}
                {e.rebateSen > 0 && line(t.taxRebate, e.rebateSen, true)}
                {e.zakatSen > 0 && line(t.taxZakat, e.zakatSen, true)}
                {line(t.taxFinal, e.finalTaxSen, false, true)}
                {line(t.taxPcbPaid, x.pcbPaidSen, true)}
                {line(`${t.taxBalance}: ${e.balanceSen > 0 ? t.taxOwe : e.balanceSen < 0 ? t.taxRefund : ""}`, Math.abs(e.balanceSen), false, true)}
              </dl>
              {x.remaining > 0 && <p className="text-xs text-stone-500">{t.taxProjected} {x.remaining}</p>}
            </>
          ) : <p className="text-sm text-stone-500">{t.taxNoData}</p>}
          <p className="text-xs text-stone-500">{t.taxVerify}</p>
        </Card>

        <Card className="gap-3 px-4 text-base">
          <h2 className="font-semibold">{t.taxClaims}</h2>
          {x?.claims.length ? (
            <ul className="divide-y divide-border text-sm">
              {x.claims.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block">{c.code} · {tp1Item(c.code)?.[lang] ?? c.code}</span>
                    <span className="block text-stone-500">{monthLabel(c.month, lang)}{c.note ? ` · ${c.note}` : ""}</span>
                  </span>
                  <span className="tabular-nums">{formatRM(c.amountSen)}</span>
                  {!locked.has(c.month) && (
                    <form action={deleteTaxClaim}>
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton variant="ghost" size="sm" className="text-destructive">{t.remove}</SubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-stone-500">{t.taxNoClaims}</p>}
        </Card>
      </Split>
    </div>
  );
}
