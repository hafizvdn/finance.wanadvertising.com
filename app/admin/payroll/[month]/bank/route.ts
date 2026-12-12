import { asc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { payslip, user } from "@/lib/schema";
import { csvRow } from "@/lib/money";

// Payment list for manual online transfer: name, bank, account, net pay.
export async function GET(_: Request, { params }: RouteContext<"/admin/payroll/[month]/bank">) {
  const session = await getSession();
  if (session?.user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const { month } = await params;
  const rows = await getDb()
    .select({ name: user.name, bank: user.bankName, account: user.bankAccount, net: payslip.netSen })
    .from(payslip).innerJoin(user, eq(payslip.userId, user.id))
    .where(eq(payslip.month, month)).orderBy(asc(user.name));
  const csv = [
    csvRow(["Nama", "Bank", "No. Akaun", "Gaji Bersih (RM)"]),
    // Account numbers as text so spreadsheets keep leading zeros.
    ...rows.map((r) => csvRow([r.name, r.bank, r.account ? `="${r.account}"`.replace(/^=/, "\t") : "", (r.net / 100).toFixed(2)])),
  ].join("\r\n");
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gaji-${month.replace(/[^\d-]/g, "")}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
