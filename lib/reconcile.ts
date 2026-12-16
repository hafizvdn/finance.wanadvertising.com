// Pure: attendance reconciliation. Puts what the fingerprint machine recorded beside what staff entered
// (skylift Mula/Tamat) and flags where they don't agree, so the admin can check before OT is paid.
import type { Day } from "./attendance.ts";

export type RecJob = { startMin: number; endMin: number | null; enteredLate: boolean };
/**
 * noPunch: skylift job on a day with no fingerprint at all. onePunch: only a sign-in or only a sign-out.
 * outside: a skylift job runs more than SLACK_MIN outside the fingerprint in–out. late: times typed in afterwards.
 * running: a job without Tamat yet.
 */
export type Flag = "noPunch" | "onePunch" | "outside" | "late" | "running";
export type RecState = "pending" | "decided" | "clear";

/** Minutes of drift between the two records that don't need a check (travel, parking, a late tap). */
export const SLACK_MIN = 30;

/** Minutes of a job outside the punch span [inMin, outMin]; an out before the in means after midnight. */
export function minutesOutside(job: { startMin: number; endMin: number }, inMin: number, outMin: number): number {
  const out = outMin < inMin ? outMin + 1440 : outMin;
  const before = Math.max(0, Math.min(job.endMin, inMin) - job.startMin);
  const after = Math.max(0, job.endMin - Math.max(job.startMin, out));
  return before + after;
}

/**
 * One staff-day. Shown when it has skylift jobs, an OT suggestion or an OT decision.
 * pending = the admin has to look (OT to decide, or something doesn't match); decided = the admin set OT
 * (0 included); clear = nothing to pay and nothing odd.
 */
export function reconcileDay(day: Day, jobs: RecJob[]): { show: boolean; flags: Flag[]; outsideMin: number; state: RecState } {
  const r = day.record;
  const hasIn = r?.inMin != null, hasOut = r?.outMin != null;
  const flags: Flag[] = [];
  let outsideMin = 0;
  if (jobs.length && !hasIn && !hasOut) flags.push("noPunch");
  if (hasIn !== hasOut && (jobs.length || day.otSuggest > 0)) flags.push("onePunch");
  if (hasIn && hasOut) {
    for (const j of jobs) if (j.endMin !== null) outsideMin += minutesOutside({ startMin: j.startMin, endMin: j.endMin }, r!.inMin!, r!.outMin!);
    if (outsideMin > SLACK_MIN) flags.push("outside");
  }
  if (jobs.some((j) => j.enteredLate)) flags.push("late");
  if (jobs.some((j) => j.endMin === null)) flags.push("running");
  const show = jobs.length > 0 || day.otSuggest > 0 || day.otDecided;
  const state: RecState = day.otDecided ? "decided" : day.otSuggest > 0 || flags.length ? "pending" : "clear";
  return { show, flags, outsideMin, state };
}
