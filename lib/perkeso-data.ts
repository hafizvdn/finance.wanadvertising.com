import { asc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { payslip, user } from "./schema";
import { perkesoProblem, type PerkesoRow } from "./perkeso";

/** One month's PERKESO rows (staff paid that month) and anyone whose ID or name would make the file invalid. */
export async function perkesoRows(month: string) {
  const rows = await getDb().select({ p: payslip, u: user }).from(payslip)
    .innerJoin(user, eq(payslip.userId, user.id)).where(eq(payslip.month, month)).orderBy(asc(user.name));
  const list = rows.filter(({ p }) => p.grossSen > 0).map(({ p, u }) => ({
    name: u.name,
    row: {
      // Foreign workers are identified by their SSFW no.; everyone else by new IC.
      icOrSsfw: (u.citizenship === "foreign" ? u.socsoNo : u.icNo) ?? "",
      name: u.name, wageSen: p.grossSen,
      socsoEr: p.socsoEr, socsoEe: p.socsoEe, eisEr: p.eisEr, eisEe: p.eisEe, skbbkEe: p.skbbkEe,
    } satisfies PerkesoRow,
  }));
  return { list, problems: list.filter((x) => perkesoProblem(x.row)).map((x) => x.name) };
}
