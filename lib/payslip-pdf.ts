// Payslip as an A4 PDF, same content as app/payslips/[id]/page.tsx. No DB or Next imports.
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { formatRM } from "./money.ts";
import type { PayslipData } from "./payslip-data";
import { LOGO_PNG_BASE64 } from "./logo-png.ts";

/** Built-in Helvetica only knows WinAnsi (cp1252): swap common lookalikes, replace anything else with "?". */
export function pdfSafe(s: string): string {
  return s
    .replace(/[−‐-‒]/g, "-")
    .replace(/ /g, " ")
    .replace(/[^\x20-\x7e -ÿ–—‘’“”•…€]/g, "?");
}

const GREY = rgb(0.42, 0.42, 0.42);
const LINE = rgb(0.85, 0.85, 0.85);

export async function payslipPdf(d: PayslipData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Slip Gaji ${d.monthLabel} - ${d.u.name}`));
  doc.setCreator("Wan Advertising Finance");
  const page = doc.addPage([595.28, 841.89]); // A4 in points
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const M = 40, W = page.getWidth() - 2 * M, GAP = 24, COL = (W - GAP) / 2;
  let y = page.getHeight() - M;

  const text = (s: string, x: number, at: number, size = 9, f: PDFFont = font, color = rgb(0, 0, 0)) =>
    page.drawText(pdfSafe(s), { x, y: at, size, font: f, color });
  const right = (s: string, xRight: number, at: number, size = 9, f: PDFFont = font, color = rgb(0, 0, 0)) =>
    text(s, xRight - f.widthOfTextAtSize(pdfSafe(s), size), at, size, f, color);
  const rule = (at: number, x = M, w = W) => page.drawLine({ start: { x, y: at }, end: { x: x + w, y: at }, thickness: 0.7, color: LINE });

  /** Word-wrap to a width; returns the lines. */
  function wrap(s: string, width: number, size: number, f: PDFFont): string[] {
    const out: string[] = [];
    let cur = "";
    for (const w of pdfSafe(s).split(" ")) {
      const next = cur ? `${cur} ${w}` : w;
      if (cur && f.widthOfTextAtSize(next, size) > width) { out.push(cur); cur = w; } else cur = next;
    }
    return cur ? [...out, cur] : out;
  }

  /** A titled column of label/amount rows starting at `top`; returns the y below it. */
  function column(x: number, top: number, title: string, rows: { label: string; sen: number; bold?: boolean }[]) {
    let at = top;
    text(title, x, at, 10, bold); at -= 5; rule(at, x, COL); at -= 13;
    for (const r of rows) {
      const f = r.bold ? bold : font;
      const lines = wrap(r.label, COL - 80, 9, f);
      lines.forEach((l, i) => text(l, x, at - i * 11, 9, f));
      right(formatRM(r.sen), x + COL, at, 9, f);
      at -= lines.length * 11 + 3;
    }
    return at;
  }

  // Header: logo, then company name beside it
  const { p, u, c, ytd } = d;
  const logo = await doc.embedPng(Uint8Array.from(atob(LOGO_PNG_BASE64), (ch) => ch.charCodeAt(0)));
  const LH = 34, LW = (logo.width / logo.height) * LH;
  page.drawImage(logo, { x: M, y: y - LH + 8, width: LW, height: LH });
  const TX = M + LW + 10;
  text(c.company_name || "Wan Advertising", TX, y - 4, 15, bold);
  right("SLIP GAJI / PAYSLIP", M + W, y - 4, 11, bold);
  right(d.monthLabel, M + W, y - 18, 10);
  let hy = y - 20;
  if (c.company_ssm) { text(`SSM: ${c.company_ssm}`, TX, hy, 8, font, GREY); hy -= 11; }
  for (const l of c.company_address ? wrap(c.company_address, W / 2 - LW, 8, font) : []) { text(l, TX, hy, 8, font, GREY); hy -= 10; }
  y = Math.min(hy, y - LH) - 4;
  rule(y); y -= 18;

  if (!d.final) {
    page.drawRectangle({ x: M, y: y - 6, width: W, height: 20, color: rgb(1, 0.95, 0.8) });
    const s = "DRAF / DRAFT";
    text(s, M + (W - bold.widthOfTextAtSize(s, 10)) / 2, y, 10, bold, rgb(0.55, 0.35, 0));
    y -= 28;
  }

  // Staff details, two pairs per line
  const info: [string, string][] = [
    ["Nama / Name", u.name], ["No. IC", u.icNo ?? "-"],
    ["Jawatan / Position", u.position ?? "-"], ["No. KWSP / EPF", u.epfNo ?? "-"],
    ["No. PERKESO", u.socsoNo ?? u.icNo ?? "-"], ["No. Cukai / Tax", u.taxNo ?? "-"],
  ];
  for (let i = 0; i < info.length; i += 2) {
    [info[i], info[i + 1]].forEach(([k, v], j) => {
      const x = M + j * (COL + GAP);
      text(k, x, y, 9, font, GREY);
      text(v, x + 95, y, 9);
    });
    y -= 14;
  }
  y -= 12;

  // Earnings | Deductions
  const total = d.statutoryRows.reduce((n, [, s]) => n + s, 0);
  const left = column(M, y, "Pendapatan / Earnings", [
    ...d.earnings.map(([label, sen]) => ({ label, sen })),
    ...d.deductions.map(([label, sen]) => ({ label: `- ${label}`, sen })),
    { label: "Gaji Kasar / Gross Pay", sen: p.grossSen, bold: true },
    ...(p.claimsSen > 0 ? [{ label: "Tuntutan / Reimbursement", sen: p.claimsSen }] : []),
  ]);
  const rightCol = column(M + COL + GAP, y, "Potongan / Deductions", [
    ...d.statutoryRows.filter(([, s]) => s > 0).map(([label, sen]) => ({ label, sen })),
    { label: "Jumlah Potongan / Total Deductions", sen: total, bold: true },
  ]);
  y = Math.min(left, rightCol) - 10;

  // Net pay box
  page.drawRectangle({ x: M, y: y - 30, width: W, height: 36, color: rgb(0.95, 0.95, 0.94), borderColor: LINE, borderWidth: 0.7 });
  text("GAJI BERSIH / NET PAY", M + 12, y - 17, 11, bold);
  right(formatRM(p.netSen), M + W - 12, y - 19, 16, bold);
  y -= 56;

  // Employer contributions | Year to date
  const er = column(M, y, "Caruman Majikan / Employer Contributions", [
    { label: "KWSP / EPF", sen: p.epfEr }, { label: "PERKESO / SOCSO", sen: p.socsoEr }, { label: "SIP / EIS", sen: p.eisEr },
  ]);
  let erY = er - 2;
  if (c.company_epf) { text(`No. majikan KWSP: ${c.company_epf}`, M, erY, 8, font, GREY); erY -= 11; }
  if (c.company_socso) { text(`No. majikan PERKESO: ${c.company_socso}`, M, erY, 8, font, GREY); erY -= 11; }
  const yt = column(M + COL + GAP, y, `Terkumpul ${d.year} / Year to Date`, [
    { label: "Gaji Kasar / Gross", sen: ytd.grossSen }, { label: "KWSP / EPF", sen: ytd.epfSen },
    { label: "PERKESO + SKBBK", sen: ytd.socsoSen }, { label: "SIP / EIS", sen: ytd.eisSen },
    { label: "PCB / MTD", sen: ytd.pcbSen }, { label: "Gaji Bersih / Net", sen: ytd.netSen },
  ]);
  y = Math.min(erY, yt) - 24;

  const foot = "Slip ini dijana oleh komputer. / This payslip is computer generated.";
  text(foot, M + (W - font.widthOfTextAtSize(foot, 8)) / 2, Math.max(y, M), 8, font, GREY);
  return doc.save();
}
