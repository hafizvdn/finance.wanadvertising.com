import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatRM } from "@/lib/money";
import { loadPayslip } from "@/lib/payslip-data";
import { PrintButton } from "./print-button";
import { Card } from "@/components/ui/card";
import { Logo } from "../../logo";
import { Button } from "@/components/ui/button";

function Row({ label, sen, bold }: { label: string; sen: number; bold?: boolean }) {
  return <div className={`flex justify-between gap-4 py-0.5 ${bold ? "font-semibold" : ""}`}><span>{label}</span><span className="tabular-nums">{formatRM(sen)}</span></div>;
}

// Payslip labels are bilingual by design (BM / English), whatever the UI language.
export default async function PayslipPage({ params }: PageProps<"/payslips/[id]">) {
  const me = await requireUser();
  const id = Number((await params).id);
  const data = await loadPayslip(id, me);
  if (!data) notFound();
  const { p, u, c, ytd, earnings, deductions, statutoryRows, year: y } = data;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <PrintButton />
        {/* A real file: phones hide "Save as PDF" deep in the print menu. */}
        <Button asChild><Link href={`/payslips/${id}/pdf`} prefetch={false}>Muat Turun PDF / Download PDF</Link></Button>
      </div>
      <Card className="px-4 gap-4 text-sm print:border-0 print:shadow-none">
        {!data.final && <p className="rounded bg-amber-100 px-2 py-1 text-center font-semibold text-amber-800">DRAF / DRAFT</p>}
        <header className="flex flex-wrap justify-between gap-2 border-b border-stone-200 pb-3">
          <div className="flex items-start gap-3">
            <Logo className="h-10 w-auto shrink-0" />
            <div>
            <div className="text-lg font-bold">{c.company_name || "Wan Advertising"}</div>
            {c.company_ssm && <div className="text-xs text-stone-500">SSM: {c.company_ssm}</div>}
            {c.company_address && <div className="text-xs text-stone-500">{c.company_address}</div>}
            </div>
          </div>
          <div className="text-right">
            <div className="font-semibold">SLIP GAJI / PAYSLIP</div>
            <div>{data.monthLabel}</div>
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
            <Row label="Gaji Kasar / Gross" sen={ytd.grossSen} />
            <Row label="KWSP / EPF" sen={ytd.epfSen} />
            <Row label="PERKESO + SKBBK" sen={ytd.socsoSen} />
            <Row label="SIP / EIS" sen={ytd.eisSen} />
            <Row label="PCB / MTD" sen={ytd.pcbSen} />
            <Row label="Gaji Bersih / Net" sen={ytd.netSen} />
          </section>
        </div>
        <p className="text-center text-xs text-stone-400">Slip ini dijana oleh komputer. / This payslip is computer generated.</p>
      </Card>
    </div>
  );
}
