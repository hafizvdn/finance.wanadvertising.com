import type { DayStatus } from "@/lib/attendance";
import type { Dict } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";

const COLOR: Record<DayStatus, string> = {
  present: "bg-emerald-100 text-emerald-800", late: "bg-amber-100 text-amber-800", missing: "bg-amber-100 text-amber-800",
  absent: "bg-red-100 text-red-800", leave: "bg-sky-100 text-sky-800", rest: "bg-stone-100 text-stone-600", holiday: "bg-stone-100 text-stone-600",
};

export function DayBadge({ status, t }: { status: DayStatus; t: Dict }) {
  return <Badge className={COLOR[status]}>{t[`att_${status}`]}</Badge>;
}
