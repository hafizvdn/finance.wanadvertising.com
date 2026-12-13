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
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Split } from "../../ui";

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
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.allLeave}</h1>
      <Split aside={
      <Card className="px-4 text-base"><form action={addAdjustment} className="grid gap-3 @sm:grid-cols-2">
        <h2 className="font-semibold @sm:col-span-2">{t.adjustment}</h2>
        <input type="hidden" name="year" value={year} />
        <div>
          <Label className="mb-2" htmlFor="adj-user">{t.name}</Label>
          <NativeSelect id="adj-user" name="userId" className="w-full">{staff.map((s) => <NativeSelectOption key={s.id} value={s.id}>{s.name}</NativeSelectOption>)}</NativeSelect>
        </div>
        <div>
          <Label className="mb-2" htmlFor="adj-type">{t.leaveType}</Label>
          <NativeSelect id="adj-type" name="type" className="w-full">
            {LEAVE_TYPES.filter((x) => x !== "emergency" && x !== "unpaid").map((x) => <NativeSelectOption key={x} value={x}>{typeLabel(t, x)}</NativeSelectOption>)}
          </NativeSelect>
        </div>
        <div>
          <Label className="mb-2" htmlFor="adj-days">{t.days} ({year})</Label>
          <Input id="adj-days" name="days" inputMode="decimal" placeholder={t.adjHint}  required />
        </div>
        <div>
          <Label className="mb-2" htmlFor="adj-note">{t.note}</Label>
          <Input id="adj-note" name="note" placeholder="Baki 2026" maxLength={200}  required />
        </div>
        <Button className="@sm:col-span-2">{t.save}</Button>
      </form></Card>
      }>
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map(([s, label]) => (
            <Button key={s} asChild variant={(status ?? "all") === s ? "default" : "outline"} className="rounded-full">
              <Link href={`?status=${s}&year=${year}`} aria-current={(status ?? "all") === s ? "page" : undefined}>{label}</Link>
            </Button>
          ))}
        </div>
        <LeaveList rows={rows} t={t} showStaff />
      </section>

      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t.balance} {year}</h2>
          <div className="flex gap-2 text-sm">
            <Button asChild variant="outline"><Link href={`?status=${status ?? "all"}&year=${year - 1}`}>← {year - 1}</Link></Button>
            <Button asChild variant="outline"><Link href={`?status=${status ?? "all"}&year=${year + 1}`}>{year + 1} →</Link></Button>
          </div>
        </div>
        <Card className="py-0 text-base gap-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs text-stone-500">
              <tr>
                <th className="px-3 py-2">{t.name}</th>
                <th className="px-3 py-2">{t.lt_annual}</th>
                <th className="px-3 py-2">{t.lt_sick}</th>
                <th className="px-3 py-2">{t.lt_unpaid}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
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
        </Card>
        {staff.some((s) => !s.joinedOn) && <p className="text-xs text-amber-700">* {t.joinedMissing}</p>}
      </section>

      </Split>
    </div>
  );
}
