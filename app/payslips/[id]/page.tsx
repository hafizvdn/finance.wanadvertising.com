import { notFound } from "next/navigation";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { payrun, payslip, user, yearTotal } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { getCompany } from "@/lib/payroll-data";
import { PrintButton } from "./print-button";
import { Card } from "@/components/ui/card";

function Row({ label, sen, bold }: { label: string; sen: number; bold?: boolean }) {
  return <div className={`flex justify-between gap-4 py-0.5 ${bold ? "font-semibold" : ""}`}><span>{label}</span><span className="tabular-nums">{formatRM(sen)}</span></div>;
}

const MONTHS = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];

// Payslip labels are bilingual by design (BM / English), whatever the UI language.
export default async function PayslipPage({ params }: PageProps<"/payslips/[id]">) {
  const me = await requireUser();
  const id = Number((await params).id);
  const db = getDb();
  const [row] = Number.isInteger(id)
    ? await db.select({ p: payslip, u: user, status: payrun.status }).from(payslip)
      .innerJoin(user, eq(payslip.userId, user.id)).innerJoin(payrun, eq(payslip.month, payrun.month)).where(eq(payslip.id, id))
    : [];
  const isAdmin = me.role === "admin";
  // Staff: own payslip, finalised only. Admin: any, including drafts (marked).
  if (!row || (!isAdmin && (row.p.userId !== me.id || row.status !== "final"))) notFound();
  const { p, u } = row;
  const [y, m] = p.month.split("-");

  const [ytd] = await db.select({
    gross: sql<number>`sum(${payslip.grossSen})::int`,
    epf: sql<number>`sum(${payslip.epfEe})::int`,
    socso: sql<number>`sum(${payslip.socsoEe} + ${payslip.skbbkEe})::int`,
    eis: sql<number>`sum(${payslip.eisEe})::int`,
    pcb: sql<number>`sum(${payslip.pcbSen})::int`,
    net: sql<number>`sum(${payslip.netSen})::int`,
  }).from(payslip).innerJoin(payrun, eq(payslip.month, payrun.month)).where(and(
    eq(payslip.userId, p.userId), gte(payslip.month, `${y}-01`), lte(payslip.month, p.month),
    // Include this payslip even while draft, so admin previews show the right YTD.
    sql`(${payrun.status} = 'final' or ${payslip.id} = ${p.id})`,
  ));
  // Months run outside the app (admin-entered) count towards YTD too, as they do for PCB.
  const [manual] = await db.select().from(yearTotal).where(and(eq(yearTotal.userId, p.userId), eq(yearTotal.year, Number(y))));
  if (manual) {
    ytd.gross += manual.grossSen; ytd.epf += manual.epfSen; ytd.socso += manual.socsoSen; ytd.eis += manual.eisSen; ytd.pcb += manual.pcbSen;
  }
  const c = await getCompany();

  const earnings: [string, number][] = [
    [p.payType === "daily" ? `Gaji Pokok / Basic (${p.workedHalfDays / 2} hari × ${formatRM(p.rateSen)})` : "Gaji Pokok / Basic Pay", p.basicSen],
  ];
  const deductions: [string, number][] = [
    ...(p.unpaidDeductSen ? [[`Cuti Tanpa Gaji / Tidak Hadir · Unpaid Leave / Absence (${(p.unpaidHalfDays + p.absentHalfDays) / 2} hari)`, p.unpaidDeductSen] as [string, number]] : []),
    ...(p.lateDeductSen ? [[`Lewat / Lateness (${p.lateMinutes} min)`, p.lateDeductSen] as [string, number]] : []),
  ];
  const statutoryRows: [string, number][] = [
    ["KWSP / EPF", p.epfEe], ["PERKESO / SOCSO", p.socsoEe], ["Lindung 24 Jam (SKBBK)", p.skbbkEe],
    ["SIP / EIS", p.eisEe], ["PCB / MTD", p.pcbSen], ["Pendahuluan Gaji / Salary Advance", p.advanceSen],
  ];
  return (
    <div className="space-y-3">
      <div className="flex justify-end print:hidden"><PrintButton /></div>
      <Card className="px-4 gap-4 text-sm print:border-0 print:shadow-none">
        {row.status !== "final" && <p className="rounded bg-amber-100 px-2 py-1 text-center font-semibold text-amber-800">DRAF / DRAFT</p>}
        <header className="flex flex-wrap justify-between gap-2 border-b border-stone-200 pb-3">
          <div>
            <div className="text-lg font-bold">{c.company_name || "Wan Advertising"}</div>
            {c.company_ssm && <div className="text-xs text-stone-500">SSM: {c.company_ssm}</div>}
            {c.company_address && <div className="text-xs text-stone-500">{c.company_address}</div>}
          </div>
          <div className="text-right">
            <div className="font-semibold">SLIP GAJI / PAYSLIP</div>
            <div>{MONTHS[Number(m) - 1]} {y}</div>
          </div>
        </header>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 sm:grid-cols-[auto_1fr_auto_1fr]">
          <dt className="text-stone-500">Nama / Name</dt><dd>{u.name}</dd>
          <dt className="text-stone-500">No. IC</dt><dd>{u.icNo ?? "—"}</dd>
          <dt className="text-stone-500">Jawatan / Position</dt><dd>{u.position ?? "—"}</dd>
          <dt className="text-stone-500">No. KWSP / EPF</dt><dd>{u.epfNo ?? "—"}</dd>
          <dt className="text-stone-500">No. PERKESO</dt><dd>{u.socsoNo ?? u.icNo ?? "—"}</dd>
          <dt className="text-stone-500">No. Cukai / Tax</dt><dd>{u.taxNo ?? "—"}</dd>
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <section>
            <h2 className="mb-1 border-b border-stone-200 font-semibold">Pendapatan / Earnings</h2>
            {earnings.map(([l, s]) => <Row key={l} label={l} sen={s} />)}
            {deductions.map(([l, s]) => <Row key={l} label={`− ${l}`} sen={s} />)}
            <Row label="Gaji Kasar / Gross Pay" sen={p.grossSen} bold />
            {p.claimsSen > 0 && <Row label="Tuntutan / Reimbursement" sen={p.claimsSen} />}
          </section>
          <section>
            <h2 className="mb-1 border-b border-stone-200 font-semibold">Potongan / Deductions</h2>
            {statutoryRows.filter(([, s]) => s > 0).map(([l, s]) => <Row key={l} label={l} sen={s} />)}
            <Row label="Jumlah Potongan / Total Deductions" sen={statutoryRows.reduce((n, [, s]) => n + s, 0)} bold />
          </section>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-stone-100 px-4 py-3 print:border print:border-stone-300">
          <span className="font-semibold">GAJI BERSIH / NET PAY</span>
          <span className="text-2xl font-bold tabular-nums">{formatRM(p.netSen)}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <section>
            <h2 className="mb-1 border-b border-stone-200 font-semibold">Caruman Majikan / Employer Contributions</h2>
            <Row label="KWSP / EPF" sen={p.epfEr} />
            <Row label="PERKESO / SOCSO" sen={p.socsoEr} />
            <Row label="SIP / EIS" sen={p.eisEr} />
            {(c.company_epf || c.company_socso) && (
              <p className="mt-1 text-xs text-stone-500">
                {c.company_epf && <>No. majikan KWSP: {c.company_epf}<br /></>}
                {c.company_socso && <>No. majikan PERKESO: {c.company_socso}</>}
              </p>
            )}
          </section>
          <section>
            <h2 className="mb-1 border-b border-stone-200 font-semibold">Terkumpul {y} / Year to Date</h2>
            <Row label="Gaji Kasar / Gross" sen={ytd.gross} />
            <Row label="KWSP / EPF" sen={ytd.epf} />
            <Row label="PERKESO + SKBBK" sen={ytd.socso} />
            <Row label="SIP / EIS" sen={ytd.eis} />
            <Row label="PCB / MTD" sen={ytd.pcb} />
            <Row label="Gaji Bersih / Net" sen={ytd.net} />
          </section>
        </div>
        <p className="text-center text-xs text-stone-400">Slip ini dijana oleh komputer. / This payslip is computer generated.</p>
      </Card>
    </div>
  );
}
