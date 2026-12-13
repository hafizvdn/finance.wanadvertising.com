import Link from "next/link";
import { desc, eq, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { leave, user, type LeaveStatus } from "@/lib/schema";
import { halfDaysToText, type Balance, type LeaveType } from "@/lib/leave";
import type { Dict } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "../ui";

const badgeColor: Record<LeaveStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

export const typeLabel = (t: Dict, type: LeaveType) => t[`lt_${type}`];

export function LeaveBadge({ status, t }: { status: LeaveStatus; t: Dict }) {
  return <Badge className={badgeColor[status]}>{t[status]}</Badge>;
}

export function selectLeave(where?: SQL) {
  return getDb()
    .select({
      id: leave.id, type: leave.type, startDate: leave.startDate, endDate: leave.endDate, half: leave.half,
      halfDays: leave.halfDays, reason: leave.reason, status: leave.status, reviewNote: leave.reviewNote,
      docKey: leave.docKey, docType: leave.docType, userId: leave.userId, staffName: user.name,
    })
    .from(leave)
    .innerJoin(user, eq(leave.userId, user.id))
    .where(where)
    .orderBy(desc(leave.startDate), desc(leave.id));
}

type Row = Awaited<ReturnType<typeof selectLeave>>[number];

export const dateRange = (r: Pick<Row, "startDate" | "endDate">) =>
  r.startDate === r.endDate ? r.startDate : `${r.startDate} → ${r.endDate}`;

export function LeaveList({ rows, t, showStaff, emptyAction }: { rows: Row[]; t: Dict; showStaff?: boolean; emptyAction?: { href: string; label: string } }) {
  if (!rows.length) return <EmptyState icon="calendar" text={t.noLeave} action={emptyAction} />;
  return (
    <Card className="gap-0 divide-y divide-border py-0 text-base">
      {rows.map((r) => (
        <Link key={r.id} href={`/leave/${r.id}`} className="row-link">
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">
              {showStaff && <span className="text-stone-500">{r.staffName} · </span>}
              {typeLabel(t, r.type)}
            </div>
            <div className="text-xs text-stone-500">{dateRange(r)}{r.half ? ` (${r.half === "am" ? t.halfAm : t.halfPm})` : ""}</div>
          </div>
          <div className="text-right">
            <div className="font-semibold tabular-nums">{halfDaysToText(r.halfDays)} {t.days.toLowerCase()}</div>
            <LeaveBadge status={r.status} t={t} />
          </div>
        </Link>
      ))}
    </Card>
  );
}

/** The balances staff care about; the rest show only when used. */
export function BalanceCards({ b, t }: { b: Record<LeaveType, Balance>; t: Dict }) {
  const shown: LeaveType[] = ["annual", "sick", ...(["hospital", "maternity", "paternity", "emergency", "unpaid"] as LeaveType[]).filter((x) => b[x].taken || b[x].pending)];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">
      {shown.map((type) => {
        const x = b[type];
        const hasBalance = x.entitled !== null;
        return (
          <Card key={type} className="gap-0 px-4">
            <div className="text-xs text-stone-500">{typeLabel(t, type)}</div>
            <div className="text-2xl font-bold tabular-nums">
              {hasBalance ? halfDaysToText(x.remaining!) : halfDaysToText(x.taken)}
              {hasBalance && <span className="text-sm font-normal text-stone-500"> / {halfDaysToText(x.entitled!)}</span>}
            </div>
            <div className="text-xs text-stone-500">
              {hasBalance ? t.balance : t.taken}{x.pending ? ` · ${halfDaysToText(x.pending)} ${t.pending.toLowerCase()}` : ""}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
