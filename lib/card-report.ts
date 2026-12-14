// Pure parser for the fingerprint machine's "Card Report" export (no DB, no Excel library: it takes the sheet as a grid of text).
// Layout: pages of 3 staff side by side; each block has "ID" / "Name" header cells, then one row per day
// ("01 SUN", "02 MON", ...) with up to 6 punch cells (on/off duty × 2, check-in/out) or "Absent".
// The parser finds those labels rather than fixed cells, so small layout differences don't break it.
import { toMin } from "./attendance.ts";

export type CardDay = { machineId: string; date: string; inMin: number | null; outMin: number | null };
export type CardStaff = { machineId: string; name: string };

/** Punches before 05:00 are the previous day's sign-out (someone who worked past midnight). */
export const NEXT_DAY_BEFORE_MIN = 5 * 60;

const DAY_LABEL = /^(\d{1,2})\s*(SUN|MON|TUE|WED|THU|FRI|SAT)$/i;
const PERIOD = /(\d{4})-(\d{2})-(\d{2})\s*~\s*(\d{4})-(\d{2})-(\d{2})/;
const norm = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

/** First non-empty cell right of (r, c), before column `stop`. */
function rightOf(grid: string[][], r: number, c: number, stop = Infinity) {
  for (let x = c + 1; x < Math.min(grid[r].length, stop); x++) if (norm(grid[r][x])) return norm(grid[r][x]);
  return "";
}

export function parseCardReport(grid: unknown[][]): { staff: CardStaff[]; days: CardDay[] } {
  const g = grid.map((row) => row.map(norm));
  // The period sets the month and year of each "dd DAY" row.
  const period = g.flat().map((s) => PERIOD.exec(s)).find(Boolean);
  if (!period) return { staff: [], days: [] };
  const startDay = Number(period[3]);
  const dateFor = (day: number) => {
    const ym = day >= startDay ? [Number(period[1]), Number(period[2])] : [Number(period[4]), Number(period[5])];
    const d = new Date(Date.UTC(ym[0], ym[1] - 1, day));
    return d.getUTCDate() === day ? d.toISOString().slice(0, 10) : null;
  };

  // Header cells: each block's "ID" and "Name".
  const ids: { r: number; c: number; id: string; name: string }[] = [];
  g.forEach((row, r) => row.forEach((cell, c) => {
    if (cell.toUpperCase() !== "ID") return;
    const id = rightOf(g, r, c);
    // "Name" sits on the row above (or the same row), left of ID, in the same block.
    let name = "";
    for (const rr of [r - 1, r]) {
      if (rr < 0) continue;
      const nc = g[rr].findLastIndex((v, x) => x < c + 3 && v.toUpperCase() === "NAME");
      if (nc >= 0 && c - nc < 6) { name = rightOf(g, rr, nc); break; }
    }
    if (/^\w+$/.test(id)) ids.push({ r, c, id, name });
  }));

  // Day rows: punches per staff per date, in the order found.
  const punches = new Map<string, Map<string, number[]>>();
  g.forEach((row, r) => {
    const labels = row.flatMap((cell, c) => (DAY_LABEL.test(cell) ? [c] : []));
    labels.forEach((c, i) => {
      const next = labels[i + 1] ?? Infinity;
      // Owner: the header nearest above whose ID cell lies inside this block's columns.
      const owner = ids.filter((h) => h.r < r && h.c >= c && h.c < next).sort((a, b) => b.r - a.r)[0];
      const date = dateFor(Number(DAY_LABEL.exec(row[c])![1]));
      if (!owner || !date) return;
      const times = row.slice(c + 1, next === Infinity ? undefined : next).map((v) => toMin(v)).filter((m): m is number => typeof m === "number");
      const byDate = punches.get(owner.id) ?? new Map<string, number[]>();
      byDate.set(date, [...(byDate.get(date) ?? []), ...times]);
      punches.set(owner.id, byDate);
    });
  });

  // Each date: first punch = in, last = out. A lone punch before noon is an in, after noon an out.
  // Early-morning punches move to the day before as its sign-out (an out earlier than the in means after midnight).
  const days: CardDay[] = [];
  for (const [machineId, byDate] of punches) {
    const dates = [...byDate.keys()].sort();
    const rec = new Map<string, { inMin: number | null; outMin: number | null }>();
    for (const date of dates) {
      const all = byDate.get(date)!.sort((a, b) => a - b);
      const early = all.filter((m) => m < NEXT_DAY_BEFORE_MIN), rest = all.filter((m) => m >= NEXT_DAY_BEFORE_MIN);
      const prev = rec.get(new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10));
      if (early.length && prev) prev.outMin = early[early.length - 1];
      if (rest.length >= 2) rec.set(date, { inMin: rest[0], outMin: rest[rest.length - 1] });
      else if (rest.length === 1) rec.set(date, rest[0] < 12 * 60 ? { inMin: rest[0], outMin: null } : { inMin: null, outMin: rest[0] });
    }
    for (const [date, r] of rec) days.push({ machineId, date, ...r });
  }
  const staff = [...new Map(ids.map((h) => [h.id, { machineId: h.id, name: h.name }])).values()];
  return { staff, days: days.sort((a, b) => a.machineId.localeCompare(b.machineId) || a.date.localeCompare(b.date)) };
}

/** Rows in the generic import format (key, date, in, out); the key is the machine ID. */
export function cardDaysToCsv(days: CardDay[]) {
  const t = (m: number | null) => (m === null ? "" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  return days.map((d) => [d.machineId, d.date, t(d.inMin), t(d.outMin)].join(",")).join("\n");
}
