import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { payrun } from "@/lib/schema";
import { getCompany } from "@/lib/payroll-data";
import { perkesoLine } from "@/lib/perkeso";
import { perkesoRows } from "@/lib/perkeso-data";

/** PERKESO ASSIST upload file (SOCSO + EIS + SKBBK) for a finalised month. */
export async function GET(_: Request, { params }: RouteContext<"/admin/payroll/[month]/perkeso">) {
  const session = await getSession();
  if (session?.user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const { month } = await params;
  const [run] = await getDb().select().from(payrun).where(eq(payrun.month, month));
  // Only final figures go to PERKESO; a draft can still change.
  if (run?.status !== "final") return new Response("Payroll not final", { status: 409 });
  const [c, { list, problems }] = await Promise.all([getCompany(), perkesoRows(month)]);
  if (!c.company_socso.trim() || problems.length) return new Response("Missing employer SOCSO no. or staff IC", { status: 409 });
  const body = list.map((x) => perkesoLine(c.company_socso, c.company_ssm, month, x.row)).join("\r\n") + "\r\n";
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=us-ascii", "Content-Disposition": `attachment; filename="PERKESO_${month}.txt"` },
  });
}
