import { getSession } from "@/lib/auth";
import { csvRow } from "@/lib/money";
import { selectClaims } from "../../claim-list";
import { claimFilters } from "../filters";

export async function GET(req: Request) {
  const session = await getSession();
  if (session?.user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const p = Object.fromEntries(new URL(req.url).searchParams);
  const { status, month, where } = claimFilters(p);
  const rows = await selectClaims(where);

  const lines = [
    csvRow(["ID", "Tarikh", "Staf", "Kategori", "Keterangan", "Jumlah (RM)", "Status", "Catatan"]),
    ...rows.map((r) => csvRow([r.id, r.spentOn, r.staffName, r.category, r.description,
      (r.amountSen / 100).toFixed(2), r.status, r.reviewNote])),
  ];
  const name = `tuntutan-${month ?? "semua"}${status ? "-" + status : ""}.csv`;
  // BOM so Excel opens UTF-8 correctly.
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` },
  });
}
