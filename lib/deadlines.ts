// Pure payroll deadline rules (no DB). Dates are "YYYY-MM-DD" and months "YYYY-MM", in Malaysia time.
// Sources: Employment Act s.19 (wages within 7 days after the wage period), EPF/SOCSO/EIS/PCB by the
// 15th of the next month, Borang EA to staff by 28 Feb, Borang E to LHDN by 31 Mar. See docs/PLAN.md.

export const DEADLINE_KINDS = ["wages", "epf", "socso", "pcb", "ea", "borangE"] as const;
export type DeadlineKind = (typeof DEADLINE_KINDS)[number];

/** period is the wage month ("2027-01") for monthly items, or the year ("2027") for EA and Borang E. */
export type Deadline = { key: string; kind: DeadlineKind; period: string; due: string };
export type DueDeadline = Deadline & { daysLeft: number };

/** How many days before the due date a reminder starts showing. Year-end forms need more preparation. */
export const SHOW_FROM_DAYS: Record<DeadlineKind, number> = { wages: 7, epf: 14, socso: 14, pcb: 14, ea: 30, borangE: 30 };

/** Valid deadline keys, e.g. "epf:2027-01" or "ea:2027". Used to check keys coming from forms. */
export const DEADLINE_KEY = /^(?:(?:wages|epf|socso|pcb):\d{4}-(?:0[1-9]|1[0-2])|(?:ea|borangE):\d{4})$/;

const pad = (n: number) => String(n).padStart(2, "0");

export function nextMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
}

/** Every month from `from` to `to`, both included. Empty if from is after to. */
export function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  for (let m = from; m <= to; m = nextMonth(m)) out.push(m);
  return out;
}

/** Whole days from a to b (negative when b is earlier). */
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** "2027-02-15" -> "15/02/2027" */
export function formatDay(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

/** All deadlines that come from paying wages for these months. */
export function deadlinesFor(months: string[]): Deadline[] {
  const out: Deadline[] = [];
  const years = new Set<number>();
  for (const m of months) {
    years.add(Number(m.slice(0, 4)));
    const n = nextMonth(m);
    out.push({ key: `wages:${m}`, kind: "wages", period: m, due: `${n}-07` });
    for (const kind of ["epf", "socso", "pcb"] as const) out.push({ key: `${kind}:${m}`, kind, period: m, due: `${n}-15` });
  }
  for (const y of years) {
    out.push({ key: `ea:${y}`, kind: "ea", period: String(y), due: `${y + 1}-02-28` });
    out.push({ key: `borangE:${y}`, kind: "borangE", period: String(y), due: `${y + 1}-03-31` });
  }
  return out;
}

/**
 * Deadlines to show today: not done, and either late or due within SHOW_FROM_DAYS.
 * Late items stay until they are marked done. Soonest first.
 */
export function dueDeadlines(all: Deadline[], done: Set<string>, today: string): DueDeadline[] {
  return all
    .filter((d) => !done.has(d.key))
    .map((d) => ({ ...d, daysLeft: daysBetween(today, d.due) }))
    .filter((d) => d.daysLeft <= SHOW_FROM_DAYS[d.kind])
    .sort((a, b) => a.due.localeCompare(b.due) || DEADLINE_KINDS.indexOf(a.kind) - DEADLINE_KINDS.indexOf(b.kind) || a.period.localeCompare(b.period));
}
