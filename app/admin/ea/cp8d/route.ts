import { asc } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { user } from "@/lib/schema";
import { csvRow } from "@/lib/money";
import { yearTotals } from "@/lib/ea-data";

const rm = (sen: number) => (sen / 100).toFixed(2);

/**
 * CP8D data (employee list for Borang E) as CSV, one row per staff paid that year.
 * shortcut: a table for keying into e-Filing / LHDN's CP8D template, not LHDN's fixed-format upload file;
 * add that format when the year's official spec is in hand.
 */
export async function GET(req: Request) {
  const session = await getSession();
  if (session?.user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const year = Number(new URL(req.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Bad year", { status: 400 });

  const [staff, totals] = await Promise.all([getDb().select().from(user).orderBy(asc(user.name)), yearTotals(year)]);
  const lines = [
    csvRow(["Nama Pekerja", "No. Cukai Pendapatan", "No. KP", "Kategori PCB", "Bil. Anak", "Tarikh Mula Kerja",
      "Saraan Kasar (RM)", "Manfaat Berupa Barangan (RM)", "Nilai Tempat Kediaman (RM)", "PCB (RM)", "Zakat (RM)",
      "KWSP Pekerja (RM)", "PERKESO + SKBBK Pekerja (RM)", "SIP Pekerja (RM)"]),
    ...staff.filter((s) => (totals.get(s.id)?.total.grossSen ?? 0) > 0).map((s) => {
      const x = totals.get(s.id)!.total;
      // Benefits in kind, living accommodation and zakat aren't tracked in the app: 0.
      return csvRow([s.name, s.taxNo, s.icNo, s.pcbCategory, s.children, s.joinedOn,
        rm(x.grossSen), "0.00", "0.00", rm(x.pcbSen), "0.00", rm(x.epfSen), rm(x.socsoSen), rm(x.eisSen)]);
    }),
  ];
  return new Response("\uFEFF" + lines.join("\r\n"), { // BOM so Excel opens UTF-8 correctly
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="cp8d-${year}.csv"` },
  });
}
