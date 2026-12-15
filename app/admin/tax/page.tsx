import Link from "next/link";
import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { yearEstimates } from "@/lib/tax-data";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { UserAvatar } from "../../avatar";
import { Icon } from "../../icons";

/** Income tax: each staff's estimated tax for the year against PCB, and a way into their TP1 claims. */
export default async function TaxPage({ searchParams }: PageProps<"/admin/tax">) {
  await requireAdmin();
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const asked = Number(sp.year);
  const year = Number.isInteger(asked) && asked >= 2000 && asked <= 2100 ? asked : Number(today.slice(0, 4));
  const [t, staff, est] = await Promise.all([
    getT(),
    getDb().select({ id: user.id, name: user.name, image: user.image, banned: user.banned }).from(user).orderBy(asc(user.name)),
    yearEstimates(year, today),
  ]);
  const rows = staff.filter((s) => !s.banned || est.has(s.id)); // former staff stay if they had income that year

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.taxTitle}</h1>
      <p className="text-sm text-stone-500">{t.taxIntro}</p>
      <Card className="px-4 text-base"><form className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-2" htmlFor="year">{t.year}</Label>
          <Input id="year" name="year" type="number" min={2000} max={2100} defaultValue={year} className="w-32" required />
        </div>
        <Button variant="outline">{t.show}</Button>
      </form></Card>
      <Card className="gap-0 divide-y divide-border py-0 text-base">
        {rows.map((s) => {
          const x = est.get(s.id);
          const bal = x?.estimate.balanceSen ?? 0;
          return (
            <Link key={s.id} href={`/admin/tax/${s.id}?year=${year}`} className="row-link">
              <UserAvatar user={s} className="size-10" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{s.name}</span>
                <span className="block text-sm text-stone-500">
                  {x ? <>{t.taxFinal}: {formatRM(x.estimate.finalTaxSen)} · PCB: {formatRM(x.pcbPaidSen)}</> : t.taxNoData}
                </span>
                {x && bal !== 0 && (
                  <span className={`block text-sm ${bal > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                    {bal > 0 ? t.taxOwe : t.taxRefund}: {formatRM(Math.abs(bal))}
                  </span>
                )}
              </span>
              <Icon name="chevronRight" className="size-4 text-stone-400" />
            </Link>
          );
        })}
      </Card>
      <p className="text-xs text-stone-500">{t.taxVerify}</p>
    </div>
  );
}
