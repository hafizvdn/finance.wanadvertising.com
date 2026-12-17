import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { staffCanSeeEa } from "@/lib/ea";
import { yearTotals } from "@/lib/ea-data";
import { getCompany } from "@/lib/payroll-data";
import { Card } from "@/components/ui/card";
import { PrintButton } from "../../[id]/print-button";

function Line({ no, label, sen, bold }: { no?: string; label: string; sen: number; bold?: boolean }) {
  return (
    <div className={`flex gap-3 py-1 ${bold ? "border-t border-stone-300 font-semibold" : ""}`}>
      <span className="w-8 shrink-0 text-stone-500">{no}</span>
      <span className="flex-1">{label}</span>
      <span className="tabular-nums">{formatRM(sen)}</span>
    </div>
  );
}

function Section({ letter, title, children }: { letter: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 border-b border-stone-300 font-semibold">{letter}. {title}</h2>
      {children}
    </section>
  );
}

/**
 * Borang EA (C.P.8A): statement of remuneration for one year. Labels are bilingual like the official form.
 * Staff: own, after the year ends. Admin: anyone (?user=), any time; marked draft while the year is running.
 */
export default async function EaPage({ params, searchParams }: PageProps<"/payslips/ea/[year]">) {
  const me = await requireUser();
  const [{ year: y }, sp] = await Promise.all([params, searchParams]);
  const year = Number(y);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const isAdmin = me.role === "admin";
  const userId = isAdmin && typeof sp.user === "string" ? sp.user : me.id;
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || (!isAdmin && !staffCanSeeEa(year, today))) notFound();

  const [[u], totals, c] = await Promise.all([
    getDb().select().from(user).where(eq(user.id, userId)),
    yearTotals(year, { userId }),
    getCompany(),
  ]);
  const x = totals.get(userId)?.total;
  if (!u || !x) notFound();
  const joinedThisYear = u.joinedOn?.startsWith(String(year));

  return (
    <div className="space-y-3">
      <div className="flex justify-end print:hidden"><PrintButton /></div>
      <Card className="gap-4 px-4 text-sm print:border-0 print:shadow-none">
        {!staffCanSeeEa(year, today) && <p className="rounded bg-amber-100 px-2 py-1 text-center font-semibold text-amber-800">DRAF — TAHUN BELUM TAMAT / DRAFT — YEAR NOT ENDED</p>}
        <header className="space-y-1 border-b border-stone-300 pb-3 text-center">
          <div className="text-xs text-stone-500">C.P.8A</div>
          <div className="text-lg font-bold">BORANG EA / FORM EA</div>
          <div className="font-semibold">PENYATA SARAAN DARIPADA PENGGAJIAN / STATEMENT OF REMUNERATION FROM EMPLOYMENT</div>
          <div>Bagi tahun berakhir 31 Disember {year} / For the year ended 31 December {year}</div>
        </header>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 sm:grid-cols-[auto_1fr_auto_1fr]">
          <dt className="text-stone-500">No. Majikan E / Employer&apos;s No.</dt><dd>{c.company_e_no || "—"}</dd>
          <dt className="text-stone-500">No. Cukai Pekerja / Employee&apos;s Tax No.</dt><dd>{u.taxNo ?? "—"}</dd>
        </dl>

        <Section letter="A" title="BUTIRAN PEKERJA / PARTICULARS OF EMPLOYEE">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 sm:grid-cols-[auto_1fr_auto_1fr]">
            <dt className="text-stone-500">Nama / Name</dt><dd>{u.name}</dd>
            <dt className="text-stone-500">Jawatan / Position</dt><dd>{u.position ?? "—"}</dd>
            <dt className="text-stone-500">No. KP / IC No.</dt><dd>{u.icNo ?? "—"}</dd>
            <dt className="text-stone-500">No. KWSP / EPF No.</dt><dd>{u.epfNo ?? "—"}</dd>
            <dt className="text-stone-500">No. PERKESO / SOCSO No.</dt><dd>{u.socsoNo ?? u.icNo ?? "—"}</dd>
            <dt className="text-stone-500">Bil. anak layak pelepasan / Children qualifying for relief</dt><dd>{u.children}</dd>
            {joinedThisYear && <><dt className="text-stone-500">Tarikh mula berkhidmat / Date of commencement</dt><dd>{u.joinedOn}</dd></>}
          </dl>
        </Section>

        <Section letter="B" title="PENDAPATAN PENGGAJIAN / EMPLOYMENT INCOME">
          <Line no="1(a)" label="Gaji kasar, upah atau gaji cuti / Gross salary, wages or leave pay" sen={x.grossSen} />
          <Line label="JUMLAH / TOTAL" sen={x.grossSen} bold />
          <p className="mt-1 text-xs text-stone-500">Tuntutan bayaran balik perbelanjaan kerja tidak termasuk. / Reimbursed work expenses are not included.</p>
        </Section>

        <Section letter="D" title="JUMLAH POTONGAN / TOTAL DEDUCTIONS">
          <Line no="1" label="Potongan Cukai Bulanan (PCB) yang dibayar kepada LHDNM / Monthly Tax Deductions (MTD) remitted to LHDNM" sen={x.pcbSen} />
        </Section>

        <Section letter="E" title="CARUMAN YANG DIBAYAR OLEH PEKERJA / CONTRIBUTIONS PAID BY EMPLOYEE">
          <Line no="1" label="KWSP — caruman wajib bahagian pekerja / EPF — compulsory employee share" sen={x.epfSen} />
          <Line no="2" label="PERKESO (termasuk SKBBK) — bahagian pekerja / SOCSO (incl. SKBBK) — employee share" sen={x.socsoSen} />
          <Line no="3" label="SIP — bahagian pekerja / EIS — employee share" sen={x.eisSen} />
        </Section>

        <footer className="grid gap-4 border-t border-stone-300 pt-3 sm:grid-cols-2">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
            <dt className="text-stone-500">Nama pegawai / Officer</dt><dd>{c.company_signer || "—"}</dd>
            <dt className="text-stone-500">Jawatan / Position</dt><dd>{c.company_signer_position || "—"}</dd>
            <dt className="text-stone-500">Tarikh / Date</dt><dd>{today}</dd>
          </dl>
          <div>
            <div className="font-semibold">{c.company_name || "Wan Advertising"}</div>
            {c.company_address && <div className="text-stone-500">{c.company_address}</div>}
            <div className="mt-8 border-t border-stone-400 pt-1 text-xs text-stone-500">Tandatangan / Signature</div>
          </div>
        </footer>
      </Card>
    </div>
  );
}
