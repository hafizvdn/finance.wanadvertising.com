// Pure leave rules (no DB). Days are stored as integer half-days to avoid float errors, like money in sen.

export const LEAVE_TYPES = ["annual", "emergency", "sick", "hospital", "maternity", "paternity", "unpaid"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

/** Types that need an MC / medical document attached. */
export const NEEDS_DOC: LeaveType[] = ["sick", "hospital"];

/** Maternity and paternity are counted in consecutive calendar days (Employment Act); the rest in working days. */
const CALENDAR_DAYS: LeaveType[] = ["maternity", "paternity"];

/**
 * Half-days a weekday is worth. Company week: Sun-Thu full, Sat half, Fri off.
 * Indexed by JS getUTCDay(): 0 = Sunday ... 6 = Saturday.
 */
export const WEEK_HALF_DAYS = [2, 2, 2, 2, 2, 0, 1];

const parse = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
};
const fmt = (d: Date) => d.toISOString().slice(0, 10);

/** Leave length in half-days. `half` is only allowed for single-day leave. */
export function countHalfDays(
  type: LeaveType, start: string, end: string, half: "am" | "pm" | null, holidays: Set<string>,
): number {
  const s = parse(start), e = parse(end);
  if (e < s) return 0;
  let total = 0;
  for (const d = new Date(s); d <= e; d.setUTCDate(d.getUTCDate() + 1)) {
    if (CALENDAR_DAYS.includes(type)) total += 2;
    else if (!holidays.has(fmt(d))) total += WEEK_HALF_DAYS[d.getUTCDay()];
  }
  return half && start === end ? Math.min(total, 1) : total;
}

/** Completed years of service on 1 Jan of `year`. */
function serviceYears(joinedOn: string | null, year: number): number {
  if (!joinedOn) return 0;
  const j = parse(joinedOn);
  let yrs = year - j.getUTCFullYear();
  if (j.getUTCMonth() > 0 || j.getUTCDate() > 1) yrs -= 1; // not yet a full year by 1 Jan
  return Math.max(0, yrs);
}

/**
 * Employment Act minimum entitlement in half-days for one leave year (calendar year).
 * null = no fixed balance (emergency uses annual, unpaid is unlimited).
 */
export function actEntitlement(type: LeaveType, joinedOn: string | null, year: number): number | null {
  const yrs = serviceYears(joinedOn, year);
  const tier = <T,>(a: T, b: T, c: T) => (yrs < 2 ? a : yrs < 5 ? b : c);
  switch (type) {
    case "annual": {
      const days = tier(8, 12, 16);
      const j = joinedOn ? parse(joinedOn) : null;
      if (j && j.getUTCFullYear() === year) {
        // Pro rata in the joining year; half a day or more rounds up (s.60E(1A)).
        // shortcut: counts the joining month as a full month; upgrade if partial months matter.
        const months = 12 - j.getUTCMonth();
        return Math.round((days * months) / 12) * 2;
      }
      if (j && j.getUTCFullYear() > year) return 0;
      return days * 2;
    }
    case "sick": return tier(14, 18, 22) * 2;
    case "hospital": return 60 * 2; // 60 days in aggregate, sick days count against it (see balances)
    case "maternity": return 98 * 2;
    case "paternity": return 7 * 2;
    default: return null;
  }
}

/** First leave year tracked in the app. Leftover from before goes in as an admin adjustment. */
export const LEAVE_START_YEAR = 2027;

export type Balance = { entitled: number | null; taken: number; pending: number; remaining: number | null };
type Row = { year: number; type: LeaveType; halfDays: number; status?: string };

/**
 * Balances for one staff for one year, in half-days.
 * Emergency leave is taken from annual leave; sick leave also uses up the 60-day hospital aggregate.
 * Unused annual leave carries over, up to `carryMaxDays`, from years since LEAVE_START_YEAR.
 */
export function computeBalances(
  joinedOn: string | null, year: number, carryMaxDays: number, leaves: Row[], adjustments: Row[],
): Record<LeaveType, Balance> {
  const sum = (rows: Row[], y: number, types: LeaveType[], status?: string) =>
    rows.filter((r) => r.year === y && types.includes(r.type) && (!status || r.status === status))
      .reduce((s, r) => s + r.halfDays, 0);
  const counts: Partial<Record<LeaveType, LeaveType[]>> = { annual: ["annual", "emergency"], hospital: ["hospital", "sick"] };

  const annualLeft = (y: number): number => {
    const carry = y > LEAVE_START_YEAR ? Math.min(carryMaxDays * 2, Math.max(0, annualLeft(y - 1))) : 0;
    return (actEntitlement("annual", joinedOn, y) ?? 0) + sum(adjustments, y, ["annual"]) + carry
      - sum(leaves, y, counts.annual!, "approved");
  };

  const out = {} as Record<LeaveType, Balance>;
  for (const t of LEAVE_TYPES) {
    const types = counts[t] ?? [t];
    const taken = sum(leaves, year, types, "approved");
    const pending = sum(leaves, year, types, "pending");
    const base = actEntitlement(t, joinedOn, year);
    if (base === null) { out[t] = { entitled: null, taken, pending, remaining: null }; continue; }
    const carry = t === "annual" && year > LEAVE_START_YEAR ? Math.min(carryMaxDays * 2, Math.max(0, annualLeft(year - 1))) : 0;
    const entitled = base + sum(adjustments, year, [t]) + carry;
    out[t] = { entitled, taken, pending, remaining: entitled - taken };
  }
  // Emergency has no own balance but draws on annual: show annual's remaining.
  out.emergency = { ...out.emergency, remaining: out.annual.remaining };
  return out;
}

export const halfDaysToText = (h: number) => (h % 2 ? (h / 2).toFixed(1) : String(h / 2));
