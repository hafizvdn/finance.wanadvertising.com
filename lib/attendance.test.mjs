// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAttendanceCsv, summariseMonth, toMin, fmtMin } from "./attendance.ts";

test("times", () => {
  assert.equal(toMin("9:05"), 545);
  assert.equal(toMin("09:05:59"), 545);
  assert.equal(toMin(""), null);
  assert.equal(toMin("25:00"), undefined);
  assert.equal(toMin("9am"), undefined);
  assert.equal(fmtMin(545), "09:05");
});

test("csv: header skipped, both date styles, bad lines reported", () => {
  const { rows, errors } = parseAttendanceCsv(
    "Username,Date,In,Out\nAli,2027-01-03,08:58,18:02\nali;04/01/2027;09:20;\nali,31/02/2027,09:00,18:00\nali,2027-01-05,,\n\n",
  );
  assert.deepEqual(rows, [
    { username: "ali", date: "2027-01-03", inMin: 538, outMin: 1082 },
    { username: "ali", date: "2027-01-04", inMin: 560, outMin: null },
  ]);
  assert.deepEqual(errors, [4, 5]); // impossible date; no times at all
});

// January 2027: the 1st is a Friday (rest), 2nd Saturday (half day, starts 8:30), 3rd Sunday.
test("month summary: absences, lateness with grace, leave, holidays, rest days", () => {
  const rec = new Map([
    ["2027-01-02", { inMin: 515, outMin: 840 }], // Sat 8:35 -> 5 min late, within grace
    ["2027-01-03", { inMin: 560, outMin: 1080 }], // Sun 9:20 -> 20 late, 10 after grace
    ["2027-01-04", { inMin: 600, outMin: null }], // Mon, forgot to clock out; 60 late -> 50
    ["2027-01-06", { inMin: 600, outMin: 1080 }], // Wed, half-day AM leave: no lateness
  ]);
  const leaves = [{ type: "annual", startDate: "2027-01-06", endDate: "2027-01-06", half: "am" }];
  const holidays = new Set(["2027-01-07"]); // Thu
  const s = summariseMonth("2027-01", rec, leaves, holidays, 10, "2027-01-08");
  assert.deepEqual(s.days.map((d) => d.status), ["rest", "present", "late", "missing", "absent", "present", "holiday", "rest"]);
  assert.equal(s.lateMinutes, 60);
  assert.equal(s.absentHalfDays, 2); // Tue the 5th
  assert.equal(s.workedHalfDays, 1 + 2 + 2 + 1); // Sat half, Sun, Mon, Wed minus AM leave
});

test("month summary: full-day leave is not absence, future days not counted", () => {
  const leaves = [{ type: "sick", startDate: "2027-01-03", endDate: "2027-01-04", half: null }];
  const s = summariseMonth("2027-01", new Map(), leaves, new Set(), 10, "2027-01-04");
  assert.deepEqual(s.days.map((d) => d.status), ["rest", "absent", "leave", "leave"]);
  assert.equal(s.absentHalfDays, 1); // only Saturday
  assert.equal(s.paidLeaveHalfDays, 4);
  const u = summariseMonth("2027-01", new Map(), [{ ...leaves[0], type: "unpaid" }], new Set(), 10, "2027-01-04");
  assert.equal(u.paidLeaveHalfDays, 0);
  assert.equal(u.absentHalfDays, 1); // unpaid leave is deducted by payroll, not again as absence
});

test("month summary: skylift jobs add to the OT suggestion without counting overlaps twice", () => {
  const rec = new Map([
    ["2027-01-03", { inMin: 540, outMin: 1080 }], // Sun 9-6, then skylift 20:00-23:15
    ["2027-01-04", { inMin: 540, outMin: 1260 }], // Mon out 21:00, skylift 19:00-22:00 overlaps
    ["2027-01-08", { inMin: null, outMin: null, otMin: 210 }], // Fri: only the confirmed OT, no punches
  ]);
  const sky = new Map([
    ["2027-01-03", [[1200, 1395]]],
    ["2027-01-04", [[1140, 1320]]],
    ["2027-01-08", [[840, 1060]]],
  ]);
  const s = summariseMonth("2027-01", rec, [], new Set(), 10, "2027-01-08", sky);
  const day = (d) => s.days.find((x) => x.date === d);
  assert.equal(day("2027-01-03").otSuggest, 180);
  assert.equal(day("2027-01-03").skyliftMin, 195);
  assert.equal(day("2027-01-04").otSuggest, 240);
  assert.equal(day("2027-01-08").otSuggest, 210);
  assert.equal(day("2027-01-08").ot, 210);
  assert.equal(day("2027-01-08").status, "rest");
  assert.equal(day("2027-01-08").punched, false);
});

test("month summary: a record with no punches on a work day is absence, not attendance", () => {
  const rec = new Map([["2027-01-03", { inMin: null, outMin: null, otMin: 120 }]]);
  const s = summariseMonth("2027-01", rec, [], new Set(), 10, "2027-01-03");
  assert.equal(s.days.at(-1).status, "absent");
  assert.equal(s.workedHalfDays, 0);
  assert.equal(s.absentHalfDays, 1 + 2); // Sat half day + Sun
});
