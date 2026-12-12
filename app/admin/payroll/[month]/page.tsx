import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { payrun, payslip, user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { finalisePayrun, restartPayrun, updatePayslip } from "@/lib/payroll-actions";

const days = (half: number) => (half ? String(half / 2) : "");
const rm = (sen: number) => (sen ? (sen / 100).toFixed(2) : "");

export default async function PayrunPage({ params }: PageProps<"/admin/payroll/[month]">) {
  await requireAdmin();
  const { month } = await params;
  const db = getDb();
  const [t, [run], slips, staff] = await Promise.all([
    getT(),
    db.select().from(payrun).where(eq(payrun.month, month)),
    db.select({ p: payslip, name: user.name, birthDate: user.birthDate, bankName: user.bankName, bankAccount: user.bankAccount }).from(payslip)
      .innerJoin(user, eq(payslip.userId, user.id)).where(eq(payslip.month, month)).orderBy(asc(user.name)),
    db.select({ id: user.id, name: user.name, payType: user.payType, rateSen: user.rateSen }).from(user).where(and(eq(user.banned, false))),
  ]);
  if (!run) notFound();
  const draft = run.status === "draft";
  const missing = staff.filter((s) => !slips.some((x) => x.p.userId === s.id) && !(s.payType && s.rateSen));
  const sum = (k: keyof typeof payslip.$inferSelect) => slips.reduce((n, x) => n + (x.p[k] as number), 0);

  return (
    <div className="space-y-4">
      <Link href="/admin/payroll" className="text-sm text-stone-500 hover:text-stone-900">← {t.back}</Link>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t.payroll} {month}</h1>
        <span className={`badge ${draft ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{draft ? t.draft : t.final}</span>
      </div>

      {draft && missing.length > 0 && (
        <p className="card border-amber-300 bg-amber-50 text-sm">
          {t.missingProfile}{" "}
          {missing.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link href={`/admin/staff/${s.id}`} className="underline">{s.name}</Link></span>)}
        </p>
      )}
      {draft && <p className="text-xs text-stone-500">{t.pcbHint}</p>}

      {slips.map(({ p, name, birthDate }) => (
        <div key={p.id} className="card space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <Link href={`/payslips/${p.id}`} className="font-semibold underline-offset-2 hover:underline">{name}</Link>
            <span className="text-lg font-bold tabular-nums">{formatRM(p.netSen)}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 text-sm tabular-nums sm:grid-cols-4">
            <span>{t.basic}: {formatRM(p.basicSen)}</span>
            <span>{t.gross}: {formatRM(p.grossSen)}</span>
            <span>KWSP: {formatRM(p.epfEe)}</span>
            <span>PERKESO: {formatRM(p.socsoEe + p.skbbkEe)}</span>
            <span>SIP: {formatRM(p.eisEe)}</span>
            {p.claimsSen > 0 && <span>{t.claimsLabel}: +{formatRM(p.claimsSen)}</span>}
            {p.unpaidDeductSen + p.lateDeductSen > 0 && <span>Potongan: −{formatRM(p.unpaidDeductSen + p.lateDeductSen)}</span>}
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
              <Num name="pcb" label={t.pcb} value={rm(p.pcbSen)} step="0.01" />
              <Num name="advance" label={t.advanceRepay} value={rm(p.advanceSen)} step="0.01" />
              <button className="btn-ghost self-end">{t.recalc}</button>
            </form>
          )}
        </div>
      ))}

      {slips.length > 0 && (
        <section className="card space-y-2 text-sm">
          <h2 className="font-semibold">{t.statutorySummary}</h2>
          <table className="w-full tabular-nums">
            <thead className="text-left text-xs text-stone-500">
              <tr><th></th><th>Pekerja</th><th>{t.employer}</th><th>{t.total}</th></tr>
            </thead>
            <tbody>
              {([
                ["KWSP (EPF)", sum("epfEe"), sum("epfEr")],
                ["PERKESO (SOCSO)", sum("socsoEe"), sum("socsoEr")],
                ["Lindung 24 Jam (SKBBK)", sum("skbbkEe"), 0],
                ["SIP (EIS)", sum("eisEe"), sum("eisEr")],
                ["PCB (LHDN)", sum("pcbSen"), 0],
              ] as const).map(([label, ee, er]) => (
                <tr key={label}><td>{label}</td><td>{formatRM(ee)}</td><td>{formatRM(er)}</td><td className="font-semibold">{formatRM(ee + er)}</td></tr>
              ))}
              <tr className="border-t border-stone-200"><td>{t.net}</td><td colSpan={3} className="font-semibold">{formatRM(sum("netSen"))}</td></tr>
            </tbody>
          </table>
          <p className="text-xs text-stone-500">{t.dueBy15}</p>
        </section>
      )}

      {slips.length > 0 && (
        <section className="card overflow-x-auto text-sm">
          <h2 className="mb-2 font-semibold">{t.bankList}</h2>
          <table className="w-full tabular-nums">
            <thead className="text-left text-xs text-stone-500">
              <tr><th>{t.name}</th><th>{t.bankName}</th><th>{t.bankAccount}</th><th className="text-right">{t.net}</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {slips.map(({ p, name, bankName, bankAccount }) => (
                <tr key={p.id}><td className="py-1">{name}</td><td>{bankName ?? "—"}</td><td className="select-all">{bankAccount ?? "—"}</td><td className="text-right">{formatRM(p.netSen)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {draft && (
        <div className="grid gap-3 sm:grid-cols-2">
          <form action={finalisePayrun} className="card space-y-2">
            <input type="hidden" name="month" value={month} />
            <p className="text-xs text-stone-500">{t.finaliseHint}</p>
            <button className="btn-primary w-full" disabled={slips.length === 0}>{t.finalise}</button>
          </form>
          <form action={restartPayrun} className="card space-y-2">
            <input type="hidden" name="month" value={month} />
            <p className="text-xs text-stone-500">{t.restartHint}</p>
            <button className="btn-danger w-full">{t.restart}</button>
          </form>
        </div>
      )}
    </div>
  );
}

function Num({ name, label, value, step }: { name: string; label: string; value: string; step: string }) {
  return (
    <label className="text-xs text-stone-600">
      {label}
      <input name={name} type="number" min={0} step={step} defaultValue={value} className="input mt-1 py-1.5 text-sm" />
    </label>
  );
}
