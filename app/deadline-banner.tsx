import Link from "next/link";
import { getT, type Dict } from "@/lib/i18n";
import { getDueDeadlines } from "@/lib/deadline-data";
import { markDeadlineDone } from "@/lib/deadline-actions";
import { formatDay, type DeadlineKind, type DueDeadline } from "@/lib/deadlines";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "./submit-button";

const LABEL: Record<DeadlineKind, { what: keyof Dict; where: keyof Dict }> = {
  wages: { what: "dlWages", where: "dlWhereWages" },
  epf: { what: "dlEpf", where: "dlWhereEpf" },
  socso: { what: "dlSocso", where: "dlWhereSocso" },
  pcb: { what: "dlPcb", where: "dlWherePcb" },
  ea: { what: "dlEa", where: "dlWhereEa" },
  borangE: { what: "dlBorangE", where: "dlWhereBorangE" },
};

function whenLabel(t: Dict, d: DueDeadline) {
  if (d.daysLeft < 0) return t.dlLate.replace("{n}", String(-d.daysLeft));
  if (d.daysLeft === 0) return t.dlToday;
  return t.dlDaysLeft.replace("{n}", String(d.daysLeft));
}

/** Payroll deadlines for the admin (Mom): wages by the 7th, EPF/SOCSO/EIS/PCB by the 15th, EA and Borang E yearly. Admin only. */
export async function DeadlineBanner() {
  const [t, items] = await Promise.all([getT(), getDueDeadlines()]);
  if (items.length === 0) return null;
  return (
    <Card className="gap-0 py-0 text-base ring-amber-300" aria-labelledby="deadlines-title">
      <h2 id="deadlines-title" className="border-b border-border px-4 py-3 font-semibold">{t.deadlines}</h2>
      <ul className="divide-y divide-border">
        {items.map((d) => {
          const late = d.daysLeft < 0;
          return (
            <li key={d.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{t[LABEL[d.kind].what]} · {d.period}</p>
                <p className="text-sm text-stone-500">{t[LABEL[d.kind].where]} · {t.dlDue} {formatDay(d.due)}</p>
              </div>
              <Badge className={late ? "bg-red-100 text-red-800" : d.daysLeft <= 3 ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-700"}>
                {whenLabel(t, d)}
              </Badge>
              <div className="flex w-full gap-2 sm:w-auto">
                {d.kind === "wages" && (
                  <Button asChild variant="outline" className="flex-1 sm:flex-none"><Link href="/admin/payroll">{t.dlOpenPayroll}</Link></Button>
                )}
                <form action={markDeadlineDone} className="flex-1 sm:flex-none">
                  <input type="hidden" name="key" value={d.key} />
                  <SubmitButton variant="outline" className="w-full">{t.dlMarkDone}</SubmitButton>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
