import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { payrun, payslip } from "@/lib/schema";
import { formatRM } from "@/lib/money";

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
      <div className="card divide-y divide-stone-100 p-0">
        {rows.length === 0 && <p className="px-4 py-3 text-center text-stone-500">{t.noPayslips}</p>}
        {rows.map((r) => (
          <Link key={r.id} href={`/payslips/${r.id}`} className="flex justify-between px-4 py-3 hover:bg-stone-50">
            <span className="font-medium">{r.month}</span>
            <span className="tabular-nums">{formatRM(r.net)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
