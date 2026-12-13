import Link from "next/link";
import { desc, eq, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { claim, claimCategory, user, type ClaimStatus } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import type { Dict } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "./ui";

const badgeColor: Record<ClaimStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-sky-100 text-sky-800",
  rejected: "bg-red-100 text-red-800",
  paid: "bg-emerald-100 text-emerald-800",
};

export function StatusBadge({ status, t }: { status: ClaimStatus; t: Dict }) {
  return <Badge className={badgeColor[status]}>{t[status]}</Badge>;
}

export function selectClaims(where?: SQL) {
  return getDb()
    .select({
      id: claim.id, amountSen: claim.amountSen, spentOn: claim.spentOn, description: claim.description,
      status: claim.status, createdAt: claim.createdAt, reviewNote: claim.reviewNote,
      receiptKey: claim.receiptKey, receiptType: claim.receiptType, userId: claim.userId,
      category: claimCategory.name, staffName: user.name,
    })
    .from(claim)
    .innerJoin(claimCategory, eq(claim.categoryId, claimCategory.id))
    .innerJoin(user, eq(claim.userId, user.id))
    .where(where)
    .orderBy(desc(claim.spentOn), desc(claim.id));
}

type Row = Awaited<ReturnType<typeof selectClaims>>[number];

export function ClaimList({ rows, t, showStaff, emptyAction }: { rows: Row[]; t: Dict; showStaff?: boolean; emptyAction?: { href: string; label: string } }) {
  if (!rows.length) return <EmptyState icon="receipt" text={t.noClaims} action={emptyAction} />;
  const total = rows.reduce((s, r) => s + (r.status === "rejected" ? 0 : r.amountSen), 0);
  return (
    <Card className="gap-0 divide-y divide-border py-0 text-base">
      {rows.map((r) => (
        <Link key={r.id} href={`/claims/${r.id}`} className="row-link">
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">
              {showStaff && <span className="text-stone-500">{r.staffName} · </span>}
              {r.category} — {r.description}
            </div>
            <div className="text-xs text-stone-500">#{r.id} · {r.spentOn}</div>
          </div>
          <div className="text-right">
            <div className="font-semibold tabular-nums">{formatRM(r.amountSen)}</div>
            <StatusBadge status={r.status} t={t} />
          </div>
        </Link>
      ))}
      <div className="flex justify-between px-4 py-3 text-sm font-semibold">
        <span>{t.total}</span>
        <span className="tabular-nums">{formatRM(total)}</span>
      </div>
    </Card>
  );
}
