import { requireUser } from "@/lib/auth";
import { loadPayslip } from "@/lib/payslip-data";
import { payslipPdf } from "@/lib/payslip-pdf";

/** Payslip as a downloadable PDF. Same access rule as the page: own finalised slips, or admin. */
export async function GET(_: Request, { params }: RouteContext<"/payslips/[id]/pdf">) {
  const me = await requireUser();
  const data = await loadPayslip(Number((await params).id), me);
  if (!data) return new Response("Not found", { status: 404 });
  const name = data.u.name.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "staff";
  const bytes = await payslipPdf(data);
  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Slip-Gaji_${data.p.month}_${name}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
