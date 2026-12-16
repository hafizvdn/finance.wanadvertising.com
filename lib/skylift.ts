// Pure skylift job-time rules (no DB). Like attendance: a Malaysia date plus minutes after that day's midnight;
// an end past 1440 means the job ran past midnight and still belongs to the day it started.
import { fmtMin, toMin } from "./attendance.ts";
import type { Span } from "./overtime.ts";

/** Longest single job we accept, so a forgotten Tamat can't turn into days of OT. */
export const MAX_JOB_MIN = 1440;

/** Malaysia (UTC+8, no daylight saving) date and minute for a moment. */
export function nowMY(now: Date): { date: string; min: number } {
  const my = new Date(now.getTime() + 8 * 3600_000);
  return { date: my.toISOString().slice(0, 10), min: my.getUTCHours() * 60 + my.getUTCMinutes() };
}

const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** Tamat: minutes after the start date's midnight for `now` (may pass 1440). */
export function endMinAt(startDate: string, now: Date): number {
  const n = nowMY(now);
  return dayDiff(startDate, n.date) * 1440 + n.min;
}

/** "21:30", or "01:15 (+1)" for a time after midnight. */
export const fmtClock = (min: number) => `${fmtMin(min % 1440)}${min >= 1440 ? " (+1)" : ""}`;

/** Duration words: 195 -> "3 j 15 min" (ms) or "3 h 15 min" (en). */
export function fmtDuration(min: number, lang: "ms" | "en"): string {
  const h = Math.floor(min / 60), m = min % 60, hu = lang === "ms" ? "j" : "h";
  return h && m ? `${h} ${hu} ${m} min` : h ? `${h} ${hu}` : `${m} min`;
}

export type JobEntry = { date: string; startMin: number; endMin: number };
export type JobError = "date" | "start" | "end" | "tooLong" | "future" | "overlap";

/**
 * A job typed in afterwards ("forgot to tap"). An end earlier than the start means after midnight.
 * `others`: the operator's other jobs that day, which it may not overlap.
 */
export function checkJobEntry(
  f: { date: string; start: string; end: string }, now: Date, others: Span[] = [],
): { ok: true; entry: JobEntry } | { ok: false; error: JobError } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date) || Number.isNaN(Date.parse(`${f.date}T00:00:00Z`))) return { ok: false, error: "date" };
  const s = toMin(f.start), e = toMin(f.end);
  if (s == null) return { ok: false, error: "start" };
  if (e == null) return { ok: false, error: "end" };
  const endMin = e <= s ? e + 1440 : e;
  if (endMin - s > MAX_JOB_MIN) return { ok: false, error: "tooLong" };
  if (endMinAt(f.date, now) < endMin) return { ok: false, error: "future" };
  if (others.some(([a, b]) => s < b && a < endMin)) return { ok: false, error: "overlap" };
  return { ok: true, entry: { date: f.date, startMin: s, endMin } };
}
