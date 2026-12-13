// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEADLINE_KEY, daysBetween, deadlinesFor, dueDeadlines, formatDay, monthsBetween, nextMonth } from "./deadlines.ts";

test("nextMonth and monthsBetween", () => {
  assert.equal(nextMonth("2027-01"), "2027-02");
  assert.equal(nextMonth("2027-12"), "2028-01");
  assert.deepEqual(monthsBetween("2026-11", "2027-02"), ["2026-11", "2026-12", "2027-01", "2027-02"]);
  assert.deepEqual(monthsBetween("2027-03", "2027-03"), ["2027-03"]);
  assert.deepEqual(monthsBetween("2027-04", "2027-03"), []);
});

test("daysBetween and formatDay", () => {
  assert.equal(daysBetween("2027-02-01", "2027-02-15"), 14);
  assert.equal(daysBetween("2027-02-16", "2027-02-15"), -1);
  assert.equal(daysBetween("2027-12-31", "2028-01-07"), 7);
  assert.equal(formatDay("2027-02-15"), "15/02/2027");
});

test("deadlinesFor: wages by the 7th, statutory by the 15th, year-end forms", () => {
  const d = deadlinesFor(["2027-12"]);
  const due = Object.fromEntries(d.map((x) => [x.key, x.due]));
  assert.deepEqual(due, {
    "wages:2027-12": "2028-01-07",
    "epf:2027-12": "2028-01-15",
    "socso:2027-12": "2028-01-15",
    "pcb:2027-12": "2028-01-15",
    "ea:2027": "2028-02-28",
    "borangE:2027": "2028-03-31",
  });
  // One EA/Borang E per year, not per month
  assert.equal(deadlinesFor(["2027-01", "2027-02"]).filter((x) => x.kind === "ea").length, 1);
});

test("dueDeadlines: window, late items stay, done items hidden", () => {
  const all = deadlinesFor(["2027-01"]);
  const keys = (today, done = new Set()) => dueDeadlines(all, done, today).map((x) => x.key);

  // 2 Feb: wages due 7 Feb (5 days), statutory due 15 Feb (13 days)
  assert.deepEqual(keys("2027-02-02"), ["wages:2027-01", "epf:2027-01", "socso:2027-01", "pcb:2027-01"]);
  // 31 Jan: wages 7 days away shows; statutory 15 days away does not yet
  assert.deepEqual(keys("2027-01-31"), ["wages:2027-01"]);
  // 20 Feb: everything is late and still shows, until marked done
  const late = dueDeadlines(all, new Set(["wages:2027-01", "epf:2027-01"]), "2027-02-20");
  assert.deepEqual(late.map((x) => [x.key, x.daysLeft]), [["socso:2027-01", -5], ["pcb:2027-01", -5]]);
  // EA shows from 29 Jan 2028 (30 days before 28 Feb), Borang E from 1 Mar
  assert.ok(!keys("2028-01-28", new Set(all.filter((x) => x.kind !== "ea").map((x) => x.key))).includes("ea:2027"));
  assert.ok(keys("2028-01-29").includes("ea:2027"));
  assert.ok(keys("2028-03-01").includes("borangE:2027"));
  assert.ok(!keys("2028-02-28").includes("borangE:2027"));
});

test("DEADLINE_KEY accepts real keys only", () => {
  for (const k of ["wages:2027-01", "epf:2027-12", "socso:2028-06", "pcb:2027-01", "ea:2027", "borangE:2027"]) assert.ok(DEADLINE_KEY.test(k), k);
  for (const k of ["epf:2027-13", "epf:2027", "ea:2027-01", "x:2027", "epf:2027-01 ", "", "company_name"]) assert.ok(!DEADLINE_KEY.test(k), k);
});
