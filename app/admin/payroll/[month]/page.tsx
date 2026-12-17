import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { payrun, payslip, user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { finalisePayrun, restartPayrun, updatePayslip } from "@/lib/payroll-actions";
import { getCompany } from "@/lib/payroll-data";
import { perkesoRows } from "@/lib/perkeso-data";
import { reconcileMonth } from "@/lib/reconcile-data";
import { BackLink } from "../../../ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SubmitButton } from "../../../submit-button";

const days = (half: number) => (half ? String(half / 2) : "");
const rm = (sen: number) => (sen ? (sen / 100).toFixed(2) : "");

export default async function PayrunPage({ params }: PageProps<"/admin/payroll/[month]">) {
  await requireAdmin();
  const { month } = await params;
  const db = getDb();
  const [t, [run], slips, staff, company, perkeso, rec] = await Promise.all([
    getT(),
    db.select().from(payrun).where(eq(payrun.month, month)),
    db.select({ p: payslip, name: user.name, birthDate: user.birthDate, bankName: user.bankName, bankAccount: user.bankAccount }).from(payslip)
      .innerJoin(user, eq(payslip.userId, user.id)).where(eq(payslip.month, month)).orderBy(asc(user.name)),
    db.select({ id: user.id, name: user.name, payType: user.payType, rateSen: user.rateSen }).from(user).where(and(eq(user.banned, false))),
    getCompany(),
    perkesoRows(month),
    reconcileMonth(month),
  ]);
  const unchecked = rec.filter((r) => r.state === "pending").length;
  const perkesoBlocked = !company.company_socso.trim() || perkeso.problems.length > 0;
  if (!run) notFound();
  const draft = run.status === "draft";
  const missing = staff.filter((s) => !slips.some((x) => x.p.userId === s.id) && !(s.payType && s.rateSen));
  const sum = (k: keyof typeof payslip.$inferSelect) => slips.reduce((n, x) => n + (x.p[k] as number), 0);

  return (
    <div className="space-y-4">
      <BackLink href="/admin/payroll" label={t.back} />
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t.payroll} {month}</h1>
        <Badge className={draft ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}>{draft ? t.draft : t.final}</Badge>
      </div>

      {draft && missing.length > 0 && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertDescription className="text-amber-900">
            <p>{t.missingProfile}{" "}
              {missing.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link href={`/admin/staff/${s.id}`} className="underline">{s.name}</Link></span>)}</p>
          </AlertDescription>
        </Alert>
      )}
      {draft && unchecked > 0 && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertDescription className="text-amber-900">
            <p>{t.recPayrollWarn.replace("{n}", String(unchecked))}{" "}
              <Link href={`/admin/attendance/reconcile?month=${month}`} className="underline">{t.recOpen}</Link></p>
          </AlertDescription>
        </Alert>
      )}
      {draft && <p className="text-xs text-stone-500">{t.pcbHint}</p>}

      {slips.map(({ p, name, birthDate }) => (
        <Card key={p.id} className="px-4 text-base gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <Link href={`/payslips/${p.id}`} className="font-semibold underline-offset-2 hover:underline">{name}</Link>
            <span className="text-lg font-bold tabular-nums">{formatRM(p.netSen)}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 text-sm tabular-nums sm:grid-cols-4">
            <span>{t.basic}: {formatRM(p.basicSen)}</span>
            {p.otSen > 0 && <span>{t.overtime}: +{formatRM(p.otSen)}</span>}
            <span>{t.gross}: {formatRM(p.grossSen)}</span>
            <span>KWSP: {formatRM(p.epfEe)}</span>
            <span>PERKESO: {formatRM(p.socsoEe + p.skbbkEe)}</span>
            <span>SIP: {formatRM(p.eisEe)}</span>
            <span>PCB: {formatRM(p.pcbSen)}{p.pcbManual ? ` (${t.pcbManualTag})` : ""}</span>
            {p.claimsSen > 0 && <span>{t.claimsLabel}: +{formatRM(p.claimsSen)}</span>}
            {p.unpaidDeductSen + p.lateDeductSen > 0 && <span>{t.deductions}: −{formatRM(p.unpaidDeductSen + p.lateDeductSen)}</span>}
          </div>
          {!birthDate && <p className="text-xs text-amber-700">{t.missingBirth}</p>}
          {draft && (
            <form action={updatePayslip} className="grid grid-cols-2 gap-2 sm:grid-cols-6">
              <input type="hidden" name="id" value={p.id} />
              {p.payType === "daily" ? (
                <Num name="worked" label={t.workedDays} value={days(p.workedHalfDays)} step="0.5" />
              ) : (<>
                <Num name="unpaid" label={t.unpaidDays} value={days(p.unpaidHalfDays)} step="0.5" />
                <Num name="absent" label={t.absentDays} value={days(p.absentHalfDays)} step="0.5" />
              </>)}
              <Num name="late" label={t.lateMinutes} value={p.lateMinutes ? String(p.lateMinutes) : ""} step="1" />
              {/* Blank = auto; the placeholder shows the auto figure. A manual amount stays until cleared. */}
              <Num name="pcb" label={t.pcb} value={p.pcbManual ? (p.pcbSen / 100).toFixed(2) : ""} step="0.01"
                placeholder={p.pcbManual ? undefined : `${t.pcbAuto} ${(p.pcbSen / 100).toFixed(2)}`} />
              <Num name="advance" label={t.advanceRepay} value={rm(p.advanceSen)} step="0.01" />
              <SubmitButton variant="outline" className="self-end">{t.recalc}</SubmitButton>
            </form>
          )}
        </Card>
      ))}

      {slips.length > 0 && (<div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
        <Card className="px-4 gap-2 text-sm">
          <h2 className="font-semibold">{t.statutorySummary}</h2>
          {/* Stacked rows instead of a 4-column table, so amounts never squeeze on a phone. */}
          <ul className="divide-y divide-border tabular-nums">
            {([
              ["KWSP (EPF)", sum("epfEe"), sum("epfEr")],
              ["PERKESO (SOCSO)", sum("socsoEe"), sum("socsoEr")],
              ["Lindung 24 Jam (SKBBK)", sum("skbbkEe"), 0],
              ["SIP (EIS)", sum("eisEe"), sum("eisEr")],
              ["PCB (LHDN)", sum("pcbSen"), 0],
            ] as const).map(([label, ee, er]) => (
              <li key={label} className="flex items-baseline justify-between gap-3 py-2">
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="text-xs text-stone-500">{t.employee} {formatRM(ee)} · {t.employer} {formatRM(er)}</span>
                </span>
                <span className="font-semibold">{formatRM(ee + er)}</span>
              </li>
            ))}
            <li className="flex justify-between py-2 font-semibold"><span>{t.net}</span><span>{formatRM(sum("netSen"))}</span></li>
          </ul>
          <p className="text-xs text-stone-500">{t.dueBy15}</p>
          <div className="space-y-2 border-t border-stone-200 pt-3">
            <h3 className="font-medium">{t.portalFiles}</h3>
            {draft ? <p className="text-xs text-stone-500">{t.portalFinalOnly}</p> : perkesoBlocked ? (
              <p className="text-xs text-amber-700">
                {!company.company_socso.trim() && <>{t.perkesoNeedsEmployer} </>}
                {perkeso.problems.length > 0 && <>{t.perkesoNeedsIc} {perkeso.problems.join(", ")}</>}
              </p>
            ) : (
              <Button asChild variant="outline" className="w-full"><a href={`/admin/payroll/${month}/perkeso`} download>{t.downloadPerkeso}</a></Button>
            )}
            <p className="text-xs text-stone-500">{t.perkesoHint}</p>
          </div>
        </Card>

        <Card className="px-4 text-sm">
          <h2 className="mb-2 font-semibold">{t.bankList}</h2>
          <ul className="divide-y divide-border tabular-nums">
            {slips.map(({ p, name, bankName, bankAccount }) => (
              <li key={p.id} className="flex items-baseline justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block font-medium">{name}</span>
                  {/* select-all: one tap selects the whole account number for copying into online banking */}
                  <span className="text-xs text-stone-500">{bankName ?? "—"} · <span className="select-all">{bankAccount ?? "—"}</span></span>
                </span>
                <span className="font-semibold">{formatRM(p.netSen)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>)}

      {draft && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="px-4 text-base"><form action={finalisePayrun} className="space-y-2">
            <input type="hidden" name="month" value={month} />
            <p className="text-xs text-stone-500">{t.finaliseHint}</p>
            <SubmitButton className="w-full" disabled={slips.length === 0}>{t.finalise}</SubmitButton>
          </form></Card>
          <Card className="px-4 text-base"><form action={restartPayrun} className="space-y-2">
            <input type="hidden" name="month" value={month} />
            <p className="text-xs text-stone-500">{t.restartHint}</p>
            <SubmitButton variant="destructive" className="w-full">{t.restart}</SubmitButton>
          </form></Card>
        </div>
      )}
    </div>
  );
}

function Num({ name, label, value, step, placeholder }: { name: string; label: string; value: string; step: string; placeholder?: string }) {
  return (
    <label className="text-xs text-stone-600">
      {label}
      <Input name={name} type="number" min={0} step={step} defaultValue={value} placeholder={placeholder} className="mt-1 py-1.5 text-sm" />
    </label>
  );
}
