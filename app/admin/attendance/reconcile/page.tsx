import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n";
import { reconcileMonth, type RecRow } from "@/lib/reconcile-data";
import { saveOt } from "@/lib/attendance-actions";
import { fmtClock, fmtDuration } from "@/lib/skylift";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BackLink, EmptyState } from "../../../ui";
import { MonthSelect } from "../../../month-select";
import { SubmitButton } from "../../../submit-button";

const isMonth = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const hrs = (min: number) => String(min / 60);

/**
 * Attendance reconciliation: per staff-day, the fingerprint in–out beside the skylift times staff entered, with
 * mismatches flagged. The admin's Lulus / Ubah / Tolak is the same per-day OT decision as on the staff's attendance
 * page (attendance.ot_min), so there is one approval path and payroll pays only what was decided here or there.
 */
export default async function ReconcilePage({ searchParams }: PageProps<"/admin/attendance/reconcile">) {
  await requireAdmin();
  const sp = await searchParams;
  const month = isMonth(sp.month) ? sp.month : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).slice(0, 7);
  const all = sp.view === "all";
  const [t, lang, rows] = await Promise.all([getT(), getLang(), reconcileMonth(month)]);
  const pending = rows.filter((r) => r.state === "pending");
  const shown = all ? rows : pending;
  const rateLabel = { normal: t.otRateNormal, rest: t.otRateRest, holiday: t.otRateHoliday };
  const dayName = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const tab = (on: boolean) => `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium ${on ? "bg-emerald-50 text-emerald-800" : "text-stone-600 hover:bg-stone-100"}`;

  return (
    <div className="space-y-4">
      <BackLink href={`/admin/attendance?month=${month}`} label={t.back} />
      <div>
        <h1 className="text-xl font-bold">{t.recTitle}</h1>
        <p className="text-sm text-stone-500">{t.recIntro}</p>
      </div>
      <Card className="px-4 text-base"><form className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-2" htmlFor="month">{t.month}</Label>
          <MonthSelect id="month" name="month" value={month} lang={lang} required />
        </div>
        {all && <input type="hidden" name="view" value="all" />}
        <Button variant="outline">{t.show}</Button>
      </form></Card>
      <nav className="flex gap-2" aria-label={t.recTitle}>
        <Link href={`?month=${month}`} className={tab(!all)} aria-current={!all ? "page" : undefined}>{t.recPending} ({pending.length})</Link>
        <Link href={`?month=${month}&view=all`} className={tab(all)} aria-current={all ? "page" : undefined}>{t.recShowAll} ({rows.length})</Link>
      </nav>
      {shown.length === 0 ? <EmptyState icon="clock" text={rows.length ? t.recAllDone : t.recNothing} /> : (
        <div className="space-y-3">
          {shown.map((r) => <Row key={`${r.userId}|${r.day.date}`} r={r} />)}
        </div>
      )}
    </div>
  );

  function Row({ r }: { r: RecRow }) {
    const { day } = r, rec = day.record;
    const badge = r.state === "pending" ? ["bg-amber-100 text-amber-800", t.recPending]
      : r.state === "decided" ? (day.ot ? ["bg-emerald-100 text-emerald-800", t.recApproved.replace("{h}", hrs(day.ot))] : ["bg-stone-100 text-stone-700", t.recRejected])
      : ["bg-stone-100 text-stone-600", t.recClear];
    const punch = rec && (rec.inMin !== null || rec.outMin !== null)
      ? `${rec.inMin === null ? "?" : fmtClock(rec.inMin)} – ${rec.outMin === null ? "?" : fmtClock(rec.outMin < (rec.inMin ?? 0) ? rec.outMin + 1440 : rec.outMin)}`
      : t.recNone;
    const hidden = <><input type="hidden" name="userId" value={r.userId} /><input type="hidden" name="date" value={day.date} /></>;
    return (
      <Card className="gap-3 px-4 text-base">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 flex-1 font-medium">{r.name} <span className="font-normal text-stone-500">· {dayName(day.date)}</span></span>
          <Badge className={badge[0]}>{badge[1]}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-stone-500">{t.recFingerprint}</dt><dd className="font-medium">{punch}</dd></div>
          <div>
            <dt className="text-stone-500">{t.recEntered}</dt>
            <dd className="font-medium">
              {r.jobs.length === 0 ? t.recNone : r.jobs.map((j) => (
                <span key={j.id} className="block">
                  {fmtClock(j.startMin)} – {j.endMin === null ? t.skyRunning : fmtClock(j.endMin)}
                  {j.enteredLate && <span className="font-normal text-stone-500"> · {t.skyLateMark}</span>}
                </span>
              ))}
            </dd>
          </div>
        </dl>
        {r.flags.length > 0 && (
          <ul className="space-y-1 text-sm text-amber-800">
            {r.flags.map((f) => <li key={f}>• {f === "outside" ? t.recFlag_outside.replace("{d}", fmtDuration(r.outsideMin, lang)) : t[`recFlag_${f}`]}</li>)}
          </ul>
        )}
        <p className="text-sm">
          {t.otSuggest.replace("{h}", hrs(day.otSuggest))}<span className="text-stone-500"> · {rateLabel[day.otKind]}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {r.state === "decided" ? (
            <form action={saveOt}>{hidden}<input type="hidden" name="hours" value="" /><SubmitButton variant="outline">{t.recReopen}</SubmitButton></form>
          ) : <>
            {day.otSuggest > 0 && (
              <form action={saveOt}>{hidden}<input type="hidden" name="hours" value={hrs(day.otSuggest)} /><SubmitButton>{t.recApprove.replace("{h}", hrs(day.otSuggest))}</SubmitButton></form>
            )}
            <form action={saveOt}>{hidden}<input type="hidden" name="hours" value="0" /><SubmitButton variant="outline">{t.recReject}</SubmitButton></form>
          </>}
          <details className="w-full sm:w-auto">
            <summary className="inline-flex min-h-11 cursor-pointer items-center px-2 text-sm font-medium text-stone-700">{t.recEdit}</summary>
            <form action={saveOt} className="mt-2 flex items-center gap-2">
              {hidden}
              <Input name="hours" type="number" inputMode="decimal" min="0" max="24" step="0.5" required aria-label={`${t.otHours} ${day.date}`}
                defaultValue={hrs(r.state === "decided" ? day.ot : day.otSuggest)} className="w-24 px-2 text-sm" />
              <SubmitButton variant="outline">{t.save}</SubmitButton>
            </form>
          </details>
          <Link href={`/admin/attendance/${r.userId}?month=${month}`} className="ml-auto inline-flex min-h-11 items-center px-2 text-sm text-stone-600 underline">{t.recFixTimes}</Link>
        </div>
      </Card>
    );
  }
}
