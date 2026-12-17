import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLang, getT } from "@/lib/i18n";
import { user } from "@/lib/schema";
import { monthAttendance } from "@/lib/attendance-data";
import { saveDay, saveOt } from "@/lib/attendance-actions";
import { fmtMin } from "@/lib/attendance";
import { fmtDuration } from "@/lib/skylift";
import { halfDaysToText } from "@/lib/leave";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { BackLink } from "../../../ui";
import { DayBadge } from "../status";
import { UserAvatar } from "../../../avatar";
import { SubmitButton } from "../../../submit-button";

/** One staff's month, day by day. Admin fixes missing clock-ins here; edited days survive a re-import. */
export default async function StaffAttendancePage({ params, searchParams }: PageProps<"/admin/attendance/[id]">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const month = typeof sp.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : null;
  if (!month) notFound();
  const [t, lang, [s], att] = await Promise.all([
    getT(), getLang(),
    getDb().select({ id: user.id, name: user.name, image: user.image }).from(user).where(eq(user.id, id)),
    monthAttendance(month, id),
  ]);
  if (!s) notFound();
  const a = att.get(id);
  const hrs = (min: number) => String(min / 60);
  const otTotal = (a?.days ?? []).reduce((n, d) => n + d.ot, 0);
  const rateLabel = { normal: t.otRateNormal, rest: t.otRateRest, holiday: t.otRateHoliday };
  const dayName = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="space-y-4">
      <BackLink href={`/admin/attendance?month=${month}`} label={t.back} />
      <div className="flex items-center gap-3">
        <UserAvatar user={s} className="size-12" />
        <div>
          <h1 className="text-xl font-bold">{s.name}</h1>
          <p className="text-sm text-stone-500">{t.attendance} · {month}</p>
        </div>
      </div>
      {a && (
        <dl className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          {[[t.workedDays, halfDaysToText(a.workedHalfDays)], [t.absentDays, halfDaysToText(a.absentHalfDays)], [t.lateMinutes, String(a.lateMinutes)], [t.overtime, t.otHoursUnit.replace("{h}", hrs(otTotal))]].map(([k, v]) => (
            <Card key={k} className="gap-1 px-2 py-3"><dt className="text-xs text-stone-500">{k}</dt><dd className="text-lg font-bold">{v}</dd></Card>
          ))}
        </dl>
      )}
      <p className="text-sm text-stone-500">{t.otHelp}</p>
      <Card className="gap-0 divide-y divide-border py-0 text-base">
        {(a?.days ?? []).map((d) => (
          <div key={d.date} className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 ${d.expected || d.record ? "" : "bg-stone-50"}`}>
            <span className="w-28 font-medium">{dayName(d.date)}</span>
            <span className="flex flex-1 flex-wrap items-center gap-2">
              <DayBadge status={d.status} t={t} />
              {d.late > 0 && <span className="text-sm text-amber-700">{t.attLateMin.replace("{n}", String(d.late))}</span>}
              {a?.edited.has(d.date) && <span className="text-xs text-stone-500">({t.attEdited})</span>}
              {d.skyliftMin > 0 && <span className="text-sm text-sky-700">{t.skyOnDay.replace("{d}", fmtDuration(d.skyliftMin, lang))}</span>}
            </span>
            {(d.expected > 0 || d.record) && (
              <form action={saveDay} className="flex w-full items-center gap-2 sm:w-auto">
                <input type="hidden" name="userId" value={id} />
                <input type="hidden" name="date" value={d.date} />
                <Input name="in" type="time" aria-label={`${t.attIn} ${d.date}`} defaultValue={fmtMin(d.record?.inMin ?? null)} className="min-w-0 flex-1 px-2 text-sm sm:w-32" />
                <Input name="out" type="time" aria-label={`${t.attOut} ${d.date}`} defaultValue={fmtMin(d.record?.outMin ?? null)} className="min-w-0 flex-1 px-2 text-sm sm:w-32" />
                <SubmitButton variant="outline">{t.save}</SubmitButton>
              </form>
            )}
            {(d.otSuggest > 0 || d.otDecided) && (
              <form action={saveOt} className="flex w-full flex-wrap items-center gap-2">
                <input type="hidden" name="userId" value={id} />
                <input type="hidden" name="date" value={d.date} />
                <span className={`flex-1 text-sm font-medium ${d.otDecided ? "text-emerald-700" : "text-amber-700"}`}>
                  {d.otDecided ? (d.ot ? t.otConfirmed.replace("{h}", hrs(d.ot)) : t.recRejected) : t.otSuggest.replace("{h}", hrs(d.otSuggest))}
                  <span className="font-normal text-stone-500"> · {rateLabel[d.otKind]}</span>
                </span>
                {/* key: React resets a server-action form after submit; a new key shows the saved value. */}
                <Input key={`${d.otDecided}${d.ot}`} name="hours" type="number" inputMode="decimal" min="0" max="24" step="0.5" aria-label={`${t.otHours} ${d.date}`}
                  defaultValue={hrs(d.otDecided ? d.ot : d.otSuggest)} className="w-20 px-2 text-sm" />
                <SubmitButton variant={d.otDecided ? "outline" : "default"}>{t.otConfirm}</SubmitButton>
              </form>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
