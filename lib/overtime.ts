// Pure overtime rules (no DB). Minutes after midnight, money in sen, like the rest of payroll.
import type { PayType } from "./payroll.ts";

/** Closing time per weekday (JS getUTCDay: 0 = Sunday). Sun-Thu 18:00, Sat 13:30, Fri is the rest day. */
export const CLOSE_MIN = [1080, 1080, 1080, 1080, 1080, null, 810];
/** Employment Act normal hours used for the hourly rate and for rest-day / holiday pay. */
export const NORMAL_DAY_MIN = 8 * 60;
/** OT is suggested in whole half-hours, and only from the first full half-hour. */
export const OT_BLOCK_MIN = 30;

export type OtKind = "normal" | "rest" | "holiday";

/** A sign-out earlier than the sign-in means it was after midnight (e.g. in 09:00, out 00:25). */
const outAfter = (inMin: number, outMin: number) => (outMin < inMin ? outMin + 1440 : outMin);

/**
 * OT minutes to suggest for one day from its punches; the admin confirms or changes them.
 * Normal day: time past closing. Rest day or public holiday: all time worked. Needs both punches.
 */
export function suggestOtMin(kind: OtKind, closeMin: number | null, inMin: number | null, outMin: number | null): number {
  if (inMin === null || outMin === null) return 0;
  return suggestOtFromSpans(kind, closeMin, [[inMin, outAfter(inMin, outMin)]]);
}

/** A stretch of work as minutes after the day's midnight; the end may pass 1440 (after midnight, same day). */
export type Span = [start: number, end: number];

/**
 * OT to suggest from several stretches on one day, e.g. the fingerprint punches plus skylift jobs.
 * Overlaps are merged first, so a skylift job inside the punched hours is not counted twice.
 */
export function suggestOtFromSpans(kind: OtKind, closeMin: number | null, spans: Span[]): number {
  const from = kind === "normal" ? closeMin : 0;
  if (from === null) return 0;
  let raw = 0, upTo = from;
  for (const [a, b] of [...spans].sort((x, y) => x[0] - y[0])) {
    const start = Math.max(a, upTo);
    if (b > start) { raw += b - start; upTo = b; }
  }
  return Math.floor(raw / OT_BLOCK_MIN) * OT_BLOCK_MIN;
}

/**
 * Pay for confirmed OT on one day (Employment Act 1955). Hourly rate = daily rate ÷ 8.
 * - Normal day, beyond normal hours (s.60(3)(a)): 1.5 × hourly.
 * - Rest day (s.60(3)(b),(c)): up to half normal hours = half a day's wages (daily-rated: one day's);
 *   up to normal hours = one day's wages (daily-rated: two days'); beyond normal hours 2 × hourly on top.
 * - Public holiday (s.60D(3)): up to normal hours = two days' wages on top of the holiday pay; beyond, 3 × hourly.
 */
export function otPaySen(kind: OtKind, minutes: number, dailySen: number, payType: PayType): number {
  if (minutes <= 0) return 0;
  const hourly = dailySen / (NORMAL_DAY_MIN / 60), extra = Math.max(0, minutes - NORMAL_DAY_MIN) / 60;
  if (kind === "normal") return Math.round(1.5 * hourly * (minutes / 60));
  if (kind === "holiday") return Math.round(2 * dailySen + 3 * hourly * extra);
  const daily = payType === "daily";
  const base = minutes <= NORMAL_DAY_MIN / 2 ? (daily ? 1 : 0.5) : daily ? 2 : 1;
  return Math.round(base * dailySen + 2 * hourly * extra);
}
