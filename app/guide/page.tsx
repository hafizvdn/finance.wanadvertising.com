import { requireUser } from "@/lib/auth";
import { getLang, getT, type Dict } from "@/lib/i18n";
import { formatRM } from "@/lib/money";
import { statutory } from "@/lib/statutory";
import { pcb } from "@/lib/pcb";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { guide, type Topic } from "./content";
import { learn, type Milestone, type Term } from "./terms";

const EXAMPLE_SEN = 300_000; // RM3,000: citizen, age 30, single, January

type Slice = { label: string; sen: number; color: string };

/** One stacked bar with a legend. Widths are shares of the bar's total. */
function Bar({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((n, s) => n + s.sen, 0);
  const shown = slices.filter((s) => s.sen > 0);
  return (
    <div className="space-y-3">
      <div className="flex h-5 overflow-hidden rounded-full bg-muted" role="img"
        aria-label={shown.map((s) => `${s.label} ${formatRM(s.sen)}`).join(", ")}>
        {shown.map((s) => <div key={s.label} className={s.color} style={{ width: `${(s.sen / total) * 100}%` }} />)}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm tabular-nums">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5 whitespace-nowrap">
            <span className={`size-2.5 shrink-0 rounded-full ${s.color}`} />
            <span className="text-stone-600">{s.label}</span>
            <span className="font-medium">{formatRM(s.sen)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MoneyFlow({ t }: { t: Dict }) {
  const s = statutory({ wageSen: EXAMPLE_SEN, citizenship: "citizen", age: 30, skbbk: true });
  const tax = pcb({ category: 1, children: 0, month: 1, grossSen: EXAMPLE_SEN, epfSen: s.epfEe, ytdGrossSen: 0, ytdEpfSen: 0, ytdPcbSen: 0 });
  const deducted = s.epfEe + s.socsoEe + s.skbbkEe + s.eisEe + tax;
  const extra = s.epfEr + s.socsoEr + s.eisEr;
  return (
    <Card className="gap-5 px-4 md:px-6">
      <div>
        <h2 className="text-lg font-semibold">{t.guideWhereMoney}</h2>
        <p className="text-sm text-stone-500">{t.guideWhereMoneyHint}</p>
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-medium">{t.guideStaffGets}</span>
          <span className="text-2xl font-bold tabular-nums text-emerald-700">{formatRM(EXAMPLE_SEN - deducted)}</span>
        </div>
        <Bar slices={[
          { label: t.net, sen: EXAMPLE_SEN - deducted, color: "bg-emerald-500" },
          { label: "KWSP", sen: s.epfEe, color: "bg-sky-500" },
          { label: "PERKESO", sen: s.socsoEe, color: "bg-amber-500" },
          { label: "SKBBK", sen: s.skbbkEe, color: "bg-orange-400" },
          { label: "SIP", sen: s.eisEe, color: "bg-violet-500" },
          { label: "PCB", sen: tax, color: "bg-rose-500" },
        ]} />
      </div>
      <div className="space-y-2 border-t border-stone-200 pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-medium">{t.guideCompanyCost}</span>
          <span className="text-2xl font-bold tabular-nums">{formatRM(EXAMPLE_SEN + extra)}</span>
        </div>
        <Bar slices={[
          { label: t.gross, sen: EXAMPLE_SEN, color: "bg-stone-400" },
          { label: "KWSP", sen: s.epfEr, color: "bg-sky-500" },
          { label: "PERKESO", sen: s.socsoEr, color: "bg-amber-500" },
          { label: "SIP", sen: s.eisEr, color: "bg-violet-500" },
        ]} />
        <p className="text-sm text-stone-500">{t.guideCompanyExtra.replace("{rm}", formatRM(extra))}</p>
      </div>
    </Card>
  );
}

function TermCard({ term, t }: { term: Term; t: Dict }) {
  return (
    <Card className="gap-3 px-4">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/15 text-2xl" aria-hidden>{term.emoji}</span>
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-tight">{term.name}</h3>
          <p className="text-xs text-stone-500">{term.full}</p>
        </div>
      </div>
      <p className="font-medium">{term.tagline}</p>
      {(term.staff || term.where) && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {term.staff && <span className="rounded-full bg-sky-100 px-2.5 py-1 font-medium text-sky-800">{t.employee}: {term.staff}</span>}
          {term.company && <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-medium text-emerald-800">{t.employer}: {term.company}</span>}
          {term.where && <span className="rounded-full bg-muted px-2.5 py-1 text-stone-600">📍 {term.where}</span>}
        </div>
      )}
      <details className="group text-sm">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium [&::-webkit-details-marker]:hidden">
          <span className="underline underline-offset-4">{t.guideReadMore}</span>
          <span className="transition-transform group-open:rotate-90" aria-hidden>›</span>
        </summary>
        <ul className="list-disc space-y-1.5 pl-5 text-stone-700">
          {term.more.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </details>
    </Card>
  );
}

function Timeline({ items }: { items: Milestone[] }) {
  return (
    <ol className="relative space-y-5 border-l-2 border-primary/40 pl-6 md:grid md:grid-cols-4 md:gap-4 md:space-y-0 md:border-l-0 md:border-t-2 md:pl-0 md:pt-6">
      {items.map((m, i) => (
        <li key={m.when} className="relative">
          <span className="absolute -left-[33px] top-0 grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground md:-top-[37px] md:left-0">
            {i + 1}
          </span>
          <p className="font-semibold">{m.when}</p>
          <p className="text-sm text-stone-600">{m.what}</p>
        </li>
      ))}
    </ol>
  );
}

function Steps({ id, title, topics }: { id: string; title: string; topics: Topic[] }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
        {topics.map((x) => (
          <Card key={x.title} className="gap-3 px-4">
            <h3 className="font-semibold">{x.title}</h3>
            <ol className="space-y-2.5 text-sm">
              {x.steps.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold">{i + 1}</span>
                  <span className="text-stone-700">{s}</span>
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
    </section>
  );
}

export default async function GuidePage() {
  const me = await requireUser();
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const g = guide(lang);
  const l = learn(lang);
  const admin = me.role === "admin";
  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-gradient-to-br from-primary/25 via-primary/10 to-transparent p-5 md:p-8">
        <p className="text-4xl" aria-hidden>📘</p>
        <h1 className="mt-2 text-2xl font-bold md:text-3xl">{t.guide}</h1>
        <p className="mt-1 max-w-prose text-stone-600">{t.guideIntro}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline"><a href="#terms">{t.guideTermsShort}</a></Button>
          <Button asChild variant="outline"><a href="#staff">{t.guideStaff}</a></Button>
          {admin && <Button asChild variant="outline"><a href="#admin">{t.guideAdmin}</a></Button>}
        </div>
      </div>

      <section id="terms" className="scroll-mt-20 space-y-4">
        <h2 className="text-xl font-bold">{t.guideTerms}</h2>
        <MoneyFlow t={t} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {l.terms.map((x) => <TermCard key={x.id} term={x} t={t} />)}
        </div>
        <Card className="gap-6 px-4 md:px-6">
          <h3 className="text-lg font-semibold">🗓️ {t.guideYear}</h3>
          <Timeline items={l.year} />
        </Card>
      </section>

      <Steps id="staff" title={t.guideStaff} topics={g.staff} />
      {admin && <Steps id="admin" title={t.guideAdmin} topics={g.admin} />}
    </div>
  );
}
