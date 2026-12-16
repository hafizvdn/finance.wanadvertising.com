// Pure attendance rules (no DB). Times are integer minutes after midnight; days are half-days, like leave.
import { countHalfDays, WEEK_HALF_DAYS, type LeaveType } from "./leave.ts";
import { CLOSE_MIN, suggestOtFromSpans, type OtKind, type Span } from "./overtime.ts";

/** Start time per weekday (JS getUTCDay: 0 = Sunday). Sun-Thu 9:00, Sat 8:30, Fri off. */
export const START_MIN = [540, 540, 540, 540, 540, null, 510];

/** "9:05", "09:05" or "09:05:30" -> 545; blank -> null; anything else -> undefined (invalid). */
export function toMin(s: string): number | null | undefined {
  const v = s.trim();
  if (!v) return null;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(v);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return undefined;
  return Number(m[1]) * 60 + Number(m[2]);
}

export const fmtMin = (m: number | null) => (m === null ? "" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);

/** "2027-01-04" or "04/01/2027" (day first, as Malaysian machines export) -> ISO date, else null. */
function toDate(s: string): string | null {
  const v = s.trim();
  let y: number, mo: number, d: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v), dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  if (iso) [y, mo, d] = [+iso[1], +iso[2], +iso[3]];
  else if (dmy) [y, mo, d] = [+dmy[3], +dmy[2], +dmy[1]];
  else return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : null;
}

export type CsvRow = { username: string; date: string; inMin: number | null; outMin: number | null };

/**
 * Generic CSV: username, date, clock-in, clock-out (one row per staff per day). A header row is skipped.
 * shortcut: generic format until the fingerprint machine's own export is known; add a converter for it then.
 */
export function parseAttendanceCsv(text: string): { rows: CsvRow[]; errors: number[] } {
  const rows: CsvRow[] = [], errors: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [u = "", d = "", a = "", b = ""] = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    const date = toDate(d), inMin = toMin(a), outMin = toMin(b);
    if (!date) { if (i > 0) errors.push(i + 1); return; } // first line without a date = header
    if (!u || inMin === undefined || outMin === undefined || (inMin === null && outMin === null)) { errors.push(i + 1); return; }
    rows.push({ username: u.toLowerCase(), date, inMin, outMin });
  });
  return { rows, errors };
}

export type DayRecord = { inMin: number | null; outMin: number | null; otMin?: number | null };
export type LeaveSpan = { type: LeaveType; startDate: string; endDate: string; half: "am" | "pm" | null };
export type DayStatus = "rest" | "holiday" | "leave" | "present" | "late" | "absent" | "missing";
/**
 * otSuggest: OT the punches and skylift jobs point to; ot: OT the admin confirmed (only this is paid).
 * otDecided: the admin has checked the day (ot may be 0 = checked, no OT); false = still waiting for a check.
 * skyliftMin: time on skylift jobs that day. punched: the day has a clock-in or clock-out. A record with no punches
 * only holds confirmed OT (e.g. a skylift job on the rest day) and counts as no attendance.
 */
export type Day = {
  date: string; expected: number; leave: number; paidLeave: number; record?: DayRecord; late: number; status: DayStatus;
  otKind: OtKind; otSuggest: number; ot: number; otDecided: boolean; skyliftMin: number; punched: boolean;
};

/**
 * One staff's month. `upTo` (inclusive) stops counting future days as absent.
 * Lateness counts only minutes beyond the grace period, and not on days with leave (e.g. half-day AM leave).
 * `skylift`: finished skylift jobs per date (minutes after that day's midnight), merged with the punches for the OT suggestion.
 */
export function summariseMonth(
  month: string, records: Map<string, DayRecord>, leaves: LeaveSpan[], holidays: Set<string>, graceMin: number, upTo: string,
  skylift: Map<string, Span[]> = new Map(),
) {
  const days: Day[] = [];
  const [y, m] = month.split("-").map(Number);
  for (const d = new Date(Date.UTC(y, m - 1, 1)); d.getUTCMonth() === m - 1; d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10), dow = d.getUTCDay(), record = records.get(date);
    const punched = !!record && (record.inMin !== null || record.outMin !== null);
    const jobs = skylift.get(date) ?? [];
    if (date > upTo) break;
    const holiday = holidays.has(date), expected = holiday ? 0 : WEEK_HALF_DAYS[dow];
    const on = (l: LeaveSpan) => l.startDate <= date && l.endDate >= date;
    const sum = (ls: LeaveSpan[]) => Math.min(expected, ls.reduce((n, l) => n + countHalfDays(l.type, date, date, l.startDate === l.endDate ? l.half : null, holidays), 0));
    const leave = sum(leaves.filter(on)), paidLeave = sum(leaves.filter((l) => on(l) && l.type !== "unpaid"));
    const start = START_MIN[dow];
    const late = record?.inMin != null && start !== null && !leave ? Math.max(0, record.inMin - start - graceMin) : 0;
    const status: DayStatus = expected === 0 ? (holiday ? "holiday" : "rest")
      : punched ? (record!.inMin === null || record!.outMin === null ? "missing" : late ? "late" : "present")
      : leave >= expected ? "leave" : "absent";
    const otKind: OtKind = holiday ? "holiday" : WEEK_HALF_DAYS[dow] === 0 ? "rest" : "normal";
    const spans: Span[] = [...jobs];
    if (record?.inMin != null && record.outMin != null) spans.push([record.inMin, record.outMin < record.inMin ? record.outMin + 1440 : record.outMin]);
    const otSuggest = suggestOtFromSpans(otKind, CLOSE_MIN[dow], spans);
    const skyliftMin = jobs.reduce((n, [a, b]) => n + b - a, 0);
    days.push({ date, expected, leave, paidLeave, record, late, status, otKind, otSuggest, ot: record?.otMin ?? 0, otDecided: record?.otMin != null, skyliftMin, punched });
  }
  const workedHalfDays = days.filter((d) => d.punched && d.expected).reduce((n, d) => n + d.expected - d.leave, 0);
  const absentHalfDays = days.filter((d) => !d.punched).reduce((n, d) => n + d.expected - d.leave, 0);
  const lateMinutes = days.reduce((n, d) => n + d.late, 0);
  const paidLeaveHalfDays = days.reduce((n, d) => n + d.paidLeave, 0); // daily-rated staff are still paid for these
  return { days, workedHalfDays, absentHalfDays, lateMinutes, paidLeaveHalfDays };
}
