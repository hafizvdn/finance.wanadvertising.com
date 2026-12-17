import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n";
import { monthJobs, operators, runningJobs } from "@/lib/skylift-data";
import { deleteJob } from "@/lib/skylift-actions";
import { fmtClock, fmtDuration, nowMY } from "@/lib/skylift";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { EmptyState, Split } from "../ui";
import { MonthSelect, monthLabel } from "../month-select";
import { AddJob, FinishFor, StartFinish } from "./forms";
import { SubmitButton } from "../submit-button";

const isMonth = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/**
 * Skylift job times. Operators tap Mula / Tamat for their own jobs and see their month; the admin also sees who is
 * working now and every operator's jobs. OT itself is confirmed on the attendance page, where these times are merged in.
 */
export default async function SkyliftPage({ searchParams }: PageProps<"/skylift">) {
  const me = await requireUser();
  const admin = me.role === "admin";
  if (!admin && !me.skyliftOperator) notFound();
  const sp = await searchParams;
  const today = nowMY(new Date()).date;
  const month = isMonth(sp.month) ? sp.month : today.slice(0, 7);
  const [t, lang, mine, running, jobs, ops] = await Promise.all([
    getT(), getLang(),
    me.skyliftOperator ? runningJobs(me.id) : Promise.resolve([]),
    admin ? runningJobs() : Promise.resolve([]),
    monthJobs(month, admin ? undefined : me.id),
    admin ? operators() : Promise.resolve([]),
  ]);
  const myJob = mine[0];
  const others = running.filter((j) => j.userId !== me.id);
  const total = jobs.reduce((n, j) => n + (j.endMin === null ? 0 : j.endMin - j.startMin), 0);
  const dayName = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{t.skylift}</h1>
        <p className="text-sm text-stone-500">{t.skyIntro}</p>
      </div>
      <Split aside={<>
        {admin && (
          <Card className="gap-3 px-4 text-base">
            <h2 className="font-semibold">{t.skyWorkingNow}</h2>
            {others.length === 0 ? <p className="text-sm text-stone-500">{t.skyNobody}</p> : (
              <ul className="divide-y divide-border">
                {others.map((j) => (
                  <li key={j.id} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{j.name}</span>
                      <span className="block text-sm text-stone-500">{t.skyRunningSince.replace("{t}", fmtClock(j.startMin))}{j.date !== today ? ` · ${dayName(j.date)}` : ""}{j.note ? ` · ${j.note}` : ""}</span>
                    </span>
                    <FinishFor userId={j.userId} t={t} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
        {(me.skyliftOperator || ops.length > 0) && (
          <Card className="px-4 text-base">
            <details>
              <summary className="cursor-pointer font-semibold">{t.skyForgot}</summary>
              <div className="@container mt-3">
                <AddJob t={t} lang={lang} today={today} me={me.id} operators={admin ? ops : undefined} />
              </div>
            </details>
          </Card>
        )}
        {admin && ops.length === 0 && <p className="text-sm text-stone-500">{t.skyNoOperators}</p>}
      </>}>
        {me.skyliftOperator && (
          <Card className="gap-3 px-4 text-base">
            {myJob && (
              <p className="font-medium text-emerald-700">
                {t.skyRunningSince.replace("{t}", fmtClock(myJob.startMin))}{myJob.date !== today ? ` · ${dayName(myJob.date)}` : ""}
                {myJob.note && <span className="block text-sm font-normal text-stone-500">{myJob.note}</span>}
              </p>
            )}
            <StartFinish key={myJob ? "on" : "off"} running={!!myJob} t={t} />
          </Card>
        )}

        <Card className="px-4 text-base"><form className="flex flex-wrap items-end gap-3">
          <div>
            <Label className="mb-2" htmlFor="month">{t.month}</Label>
            <MonthSelect id="month" name="month" value={month} lang={lang} ahead={0} />
          </div>
          <Button variant="outline">{t.show}</Button>
        </form></Card>

        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">{t.skyMonthJobs} · {monthLabel(month, lang)}</h2>
          {total > 0 && <span className="text-sm text-stone-500">{t.skyTotal.replace("{d}", fmtDuration(total, lang))}</span>}
        </div>
        {jobs.length === 0 ? <EmptyState icon="clock" text={t.skyNone} /> : (
          <Card className="gap-0 divide-y divide-border py-0 text-base">
            {jobs.map((j) => (
              <div key={j.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {dayName(j.date)} · {fmtClock(j.startMin)}{j.endMin !== null && ` – ${fmtClock(j.endMin)}`}
                  </span>
                  <span className="block text-sm text-stone-500">
                    {admin && `${j.name} · `}
                    {j.endMin === null ? t.skyRunning : fmtDuration(j.endMin - j.startMin, lang)}
                    {j.note && ` · ${j.note}`}
                  </span>
                  {j.enteredLate && <span className="mt-1 inline-block rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{t.skyLateMark}</span>}
                </span>
                {(admin || j.userId === me.id) && (
                  <details className="text-sm">
                    <summary className="cursor-pointer py-2 text-stone-500">{t.skyDelete}</summary>
                    <form action={deleteJob} className="pt-1">
                      <input type="hidden" name="id" value={j.id} />
                      <SubmitButton variant="destructive" size="sm">{t.skyDeleteSure}</SubmitButton>
                    </form>
                  </details>
                )}
              </div>
            ))}
          </Card>
        )}
        <p className="text-sm text-stone-500">{t.skyOtNote}</p>
      </Split>
    </div>
  );
}
