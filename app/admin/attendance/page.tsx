import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLang, getT } from "@/lib/i18n";
import { MonthSelect } from "../../month-select";
import { user } from "@/lib/schema";
import { getGrace, monthAttendance } from "@/lib/attendance-data";
import { setGrace } from "@/lib/attendance-actions";
import { halfDaysToText } from "@/lib/leave";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Split } from "../../ui";
import { Icon } from "../../icons";
import { ImportForm } from "./import-form";
import { UserAvatar } from "../../avatar";
import { SubmitButton } from "../../submit-button";

const isMonth = (s: string | undefined): s is string => !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

export default async function AttendancePage({ searchParams }: PageProps<"/admin/attendance">) {
  await requireAdmin();
  const sp = await searchParams;
  const m = typeof sp.month === "string" ? sp.month : undefined;
  const month = isMonth(m) ? m : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).slice(0, 7);
  const [t, att, grace, lang, staff] = await Promise.all([
    getT(), monthAttendance(month), getGrace(), getLang(),
    getDb().select({ id: user.id, name: user.name, image: user.image }).from(user).where(eq(user.banned, false)).orderBy(user.name),
  ]);
  const rows = staff.filter((s) => att.has(s.id));
  const days = (h: number) => halfDaysToText(h);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t.attendance}</h1>
        <Button asChild variant="outline"><Link href={`/admin/attendance/reconcile?month=${month}`}>{t.recOpen}</Link></Button>
      </div>
      <Split aside={<>
        <Card className="px-4 text-base"><ImportForm t={t} /></Card>
        <Card className="px-4 text-base"><form action={setGrace} className="flex items-end gap-3">
          <div className="flex-1">
            <Label className="mb-2" htmlFor="grace">{t.attGrace}</Label>
            <Input id="grace" name="grace" type="number" min={0} max={120} defaultValue={grace} required />
          </div>
          <SubmitButton variant="outline">{t.save}</SubmitButton>
        </form></Card>
      </>}>
        <Card className="px-4 text-base"><form className="flex flex-wrap items-end gap-3">
          <div>
            <Label className="mb-2" htmlFor="month">{t.month}</Label>
            <MonthSelect id="month" name="month" value={month} lang={lang} required />
          </div>
          <Button variant="outline">{t.show}</Button>
        </form></Card>
        <p className="text-sm text-stone-500">{t.attPrefillNote}</p>
        {rows.length === 0 ? <EmptyState icon="clock" text={t.attNoRecords} /> : (
          <Card className="gap-0 divide-y divide-border py-0 text-base">
            {rows.map((s) => {
              const a = att.get(s.id)!;
              return (
                <Link key={s.id} href={`/admin/attendance/${s.id}?month=${month}`} className="row-link">
                  <UserAvatar user={s} className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{s.name}</span>
                    <span className="block text-sm text-stone-500">
                      {t.workedDays}: {days(a.workedHalfDays)} · {t.absentDays}: <span className={a.absentHalfDays ? "font-medium text-red-700" : ""}>{days(a.absentHalfDays)}</span> · {t.lateMinutes}: <span className={a.lateMinutes ? "font-medium text-amber-700" : ""}>{a.lateMinutes}</span>
                      {(() => { const n = a.days.filter((d) => d.otSuggest > 0 && !d.otDecided).length; return n > 0 && <> · <span className="font-medium text-amber-700">{t.otPending.replace("{n}", String(n))}</span></>; })()}
                    </span>
                  </span>
                  <Icon name="chevronRight" className="size-4 text-stone-400" />
                </Link>
              );
            })}
          </Card>
        )}
      </Split>
    </div>
  );
}
