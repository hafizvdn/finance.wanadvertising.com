// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { countHalfDays, actEntitlement, halfDaysToText, computeBalances } from "./leave.ts";

const none = new Set();
// 2027-01-03 is a Sunday.

test("work week: Sun-Thu full, Fri off, Sat half", () => {
  assert.equal(countHalfDays("annual", "2027-01-03", "2027-01-07", null, none), 10); // Sun-Thu = 5 days
  assert.equal(countHalfDays("annual", "2027-01-08", "2027-01-08", null, none), 0);  // Friday
  assert.equal(countHalfDays("annual", "2027-01-09", "2027-01-09", null, none), 1);  // Saturday = 0.5
  assert.equal(countHalfDays("annual", "2027-01-03", "2027-01-09", null, none), 11); // full week = 5.5
});

test("holidays are skipped", () => {
  assert.equal(countHalfDays("annual", "2027-01-03", "2027-01-05", null, new Set(["2027-01-04"])), 4);
});

test("half day only on single-day leave, and Saturday stays half", () => {
  assert.equal(countHalfDays("annual", "2027-01-03", "2027-01-03", "am", none), 1);
  assert.equal(countHalfDays("annual", "2027-01-09", "2027-01-09", "pm", none), 1);
  assert.equal(countHalfDays("annual", "2027-01-08", "2027-01-08", "am", none), 0);
  assert.equal(countHalfDays("annual", "2027-01-03", "2027-01-04", "am", none), 4); // ignored for ranges
});

test("maternity counts calendar days", () => {
  assert.equal(countHalfDays("maternity", "2027-01-03", "2027-01-09", null, new Set(["2027-01-04"])), 14);
});

test("end before start is zero", () => {
  assert.equal(countHalfDays("annual", "2027-01-05", "2027-01-03", null, none), 0);
});

test("Employment Act entitlements by service", () => {
  assert.equal(actEntitlement("annual", "2026-01-01", 2027), 8 * 2);   // 1 year
  assert.equal(actEntitlement("annual", "2024-06-15", 2027), 12 * 2);  // 2 full years by 1 Jan 2027
  assert.equal(actEntitlement("annual", "2021-01-01", 2027), 16 * 2);  // 6 years
  assert.equal(actEntitlement("sick", "2021-01-01", 2027), 22 * 2);
  assert.equal(actEntitlement("sick", null, 2027), 14 * 2);
  assert.equal(actEntitlement("unpaid", null, 2027), null);
});

test("annual leave pro rata in joining year", () => {
  assert.equal(actEntitlement("annual", "2027-07-10", 2027), 4 * 2); // 8 * 6/12 = 4
  assert.equal(actEntitlement("annual", "2027-10-01", 2027), 2 * 2); // 8 * 3/12 = 2
  assert.equal(actEntitlement("annual", "2027-12-01", 2027), 1 * 2); // 8 * 1/12 = 0.67 -> 1
  assert.equal(actEntitlement("annual", "2028-02-01", 2027), 0);     // not joined yet
});

test("balances: emergency uses annual, sick uses hospital, pending separate", () => {
  const leaves = [
    { year: 2027, type: "annual", halfDays: 4, status: "approved" },
    { year: 2027, type: "emergency", halfDays: 2, status: "approved" },
    { year: 2027, type: "annual", halfDays: 2, status: "pending" },
    { year: 2027, type: "annual", halfDays: 6, status: "rejected" },
    { year: 2027, type: "sick", halfDays: 6, status: "approved" },
  ];
  const b = computeBalances("2021-01-01", 2027, 5, leaves, []);
  assert.deepEqual(b.annual, { entitled: 32, taken: 6, pending: 2, remaining: 26 });
  assert.equal(b.emergency.remaining, 26);
  assert.equal(b.sick.remaining, 44 - 6);
  assert.equal(b.hospital.remaining, 120 - 6);
  assert.equal(b.unpaid.remaining, null);
});

test("carry over capped, starts after LEAVE_START_YEAR, adjustments count", () => {
  const adj = [{ year: 2027, type: "annual", halfDays: 6 }]; // +3 days leftover from 2026
  // 2027: 16 + 3 = 19 days, took 10 -> 9 left -> carry capped at 5 into 2028
  const leaves = [{ year: 2027, type: "annual", halfDays: 20, status: "approved" }];
  assert.equal(computeBalances("2021-01-01", 2027, 5, leaves, adj).annual.entitled, 38);
  assert.equal(computeBalances("2021-01-01", 2028, 5, leaves, adj).annual.entitled, 32 + 10);
  assert.equal(computeBalances("2021-01-01", 2028, 0, leaves, adj).annual.entitled, 32);
  // overspent year carries nothing (not negative)
  const over = [{ year: 2027, type: "annual", halfDays: 40, status: "approved" }];
  assert.equal(computeBalances("2021-01-01", 2028, 5, over, []).annual.entitled, 32);
});

test("halfDaysToText", () => {
  assert.equal(halfDaysToText(11), "5.5");
  assert.equal(halfDaysToText(4), "2");
});
