import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { payrun, payslip } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { EmptyState } from "../ui";
import { Icon } from "../icons";
import { Card } from "@/components/ui/card";

export default async function MyPayslipsPage() {
  const me = await requireUser();
  const [t, rows] = await Promise.all([
    getT(),
    getDb().select({ id: payslip.id, month: payslip.month, net: payslip.netSen }).from(payslip)
      .innerJoin(payrun, eq(payslip.month, payrun.month))
      .where(and(eq(payslip.userId, me.id), eq(payrun.status, "final"))) // staff see only finalised pay
      .orderBy(desc(payslip.month)),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.myPayslips}</h1>
      {rows.length === 0 ? <EmptyState icon="wallet" text={t.noPayslips} /> : (
        <Card className="gap-0 divide-y divide-border py-0 text-base">
          {rows.map((r) => (
            <Link key={r.id} href={`/payslips/${r.id}`} className="row-link">
              <span className="flex-1 font-medium">{r.month}</span>
              <span className="font-semibold tabular-nums">{formatRM(r.net)}</span>
              <Icon name="chevronRight" className="size-4 text-stone-400" />
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
