// Pure: PERKESO ASSIST upload file, "Combine SOCSO + EIS Contribution Text File Format" v2.1 (13 Feb 2026),
// required from 1 Oct 2026. One fixed-width line of 278 characters per employee. Money in sen.

export type PerkesoRow = {
  icOrSsfw: string; // new IC (citizens, PR) or Social Security Foreign Worker no.
  name: string;
  wageSen: number;
  socsoEr: number; socsoEe: number; eisEr: number; eisEe: number; skbbkEe: number;
};

/** Fixed-width files count characters: drop accents and anything outside printable ASCII. */
const ascii = (s: string) => s.normalize("NFKD").replace(/[^\x20-\x7E]/g, "");

/** Left-justified text, space-filled, cut to width. */
const text = (s: string, width: number) => ascii(s).slice(0, width).padEnd(width, " ");

/** Right-justified sen amount. PERKESO's sample writes at least 4 digits ("0590", "0000"), then spaces. */
function amount(sen: number, width: number): string {
  if (!Number.isInteger(sen) || sen < 0) throw new Error(`bad amount ${sen}`);
  const s = String(sen).padStart(4, "0");
  if (s.length > width) throw new Error(`amount ${sen} too wide for ${width}`);
  return s.padStart(width, " ");
}

/** "2027-01" -> "012027" (MMYYYY). */
const mmyyyy = (month: string) => month.slice(5, 7) + month.slice(0, 4);

export function perkesoLine(employerCode: string, ssmNo: string, month: string, r: PerkesoRow): string {
  const line =
    text(employerCode.trim().toUpperCase(), 12) +  // 1-12    employer code
    text(ssmNo.trim(), 20) +                        // 13-32   MyCoID / SSM no. (optional)
    text(r.icOrSsfw.replace(/[\s-]/g, ""), 12) +    // 33-44   IC / SSFW no.
    text(r.name.trim().toUpperCase(), 150) +        // 45-194  name as per IC
    mmyyyy(month) +                                 // 195-200 contribution month
    amount(r.wageSen, 14) +                         // 201-214 salary
    amount(r.socsoEr, 6) + amount(r.socsoEe, 6) +   // 215-226 SOCSO employer, employee
    amount(r.eisEr, 6) + amount(r.eisEe, 6) +       // 227-238 EIS employer, employee
    amount(r.skbbkEe, 6) +                          // 239-244 SKBBK employee
    " ".repeat(34);                                 // 245-278 fillers
  if (line.length !== 278) throw new Error(`line is ${line.length} characters`);
  return line;
}

/** What stops a staff member's line being valid, if anything (shown to admin before downloading). */
export function perkesoProblem(r: Pick<PerkesoRow, "icOrSsfw" | "name">): "id" | "name" | null {
  const id = r.icOrSsfw.replace(/[\s-]/g, "");
  if (!/^[A-Za-z0-9]{1,12}$/.test(id)) return "id";
  if (!ascii(r.name).trim()) return "name";
  return null;
}
