// Money is stored as integer sen. Never use floats for ringgit.

/** "12.50", "RM 1,200", "7.5" -> sen. Returns null if not a valid positive amount. */
export function parseRinggit(input: string): number | null {
  const s = input.replace(/^\s*RM/i, "").replace(/[\s,]/g, "");
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const sen = Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
  return sen > 0 ? sen : null;
}

export function formatRM(sen: number): string {
  // Non-breaking space: "RM" never wraps away from the amount.
  return "RM " + (sen / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** One CSV line. Quotes every cell and defuses spreadsheet formulas (=, +, -, @) typed by staff. */
export function csvRow(cells: (string | number | null | undefined)[]): string {
  return cells
    .map((c) => {
      let v = c == null ? "" : String(c);
      if (typeof c === "string" && /^[=+\-@\t\r]/.test(v)) v = "'" + v;
      return '"' + v.replace(/"/g, '""') + '"';
    })
    .join(",");
}
