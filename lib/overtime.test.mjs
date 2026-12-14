import { test } from "node:test";
import assert from "node:assert/strict";
import { CLOSE_MIN, otPaySen, suggestOtMin } from "./overtime.ts";

const sun = CLOSE_MIN[0], sat = CLOSE_MIN[6];

test("suggestOtMin: normal day counts time past closing in whole half-hours", () => {
  assert.equal(suggestOtMin("normal", sun, 540, 1100), 0); // 18:20, under 30 min
  assert.equal(suggestOtMin("normal", sun, 540, 1110), 30); // 18:30
  assert.equal(suggestOtMin("normal", sun, 540, 1410), 330); // 23:30 -> 5.5 h
  assert.equal(suggestOtMin("normal", sat, 510, 900), 90); // Saturday 15:00 vs 13:30
});

test("suggestOtMin: sign-out after midnight belongs to the same day", () => {
  assert.equal(suggestOtMin("normal", sun, 540, 25), 360); // 00:25 is 6 h 25 past 18:00 -> 6 h
});

test("suggestOtMin: rest day and holiday count all time worked; missing punch = 0", () => {
  assert.equal(suggestOtMin("rest", null, 1045, 1265), 210); // Fri 17:25-21:05
  assert.equal(suggestOtMin("holiday", null, 540, 1080), 540);
  assert.equal(suggestOtMin("normal", sun, null, 1410), 0);
  assert.equal(suggestOtMin("normal", sun, 540, null), 0);
});

test("otPaySen: monthly RM2,600 -> daily RM100, hourly RM12.50", () => {
  const d = 10_000;
  assert.equal(otPaySen("normal", 120, d, "monthly"), 3750); // 2 h × 1.5 × 12.50
  assert.equal(otPaySen("rest", 180, d, "monthly"), 5000); // up to 4 h: half day
  assert.equal(otPaySen("rest", 480, d, "monthly"), 10_000); // up to 8 h: one day
  assert.equal(otPaySen("rest", 600, d, "monthly"), 10_000 + 5000); // + 2 h × 2 × 12.50
  assert.equal(otPaySen("holiday", 300, d, "monthly"), 20_000); // two days
  assert.equal(otPaySen("holiday", 540, d, "monthly"), 20_000 + 3750); // + 1 h × 3 × 12.50
  assert.equal(otPaySen("normal", 0, d, "monthly"), 0);
});

test("otPaySen: daily-rated rest day pays one / two days", () => {
  assert.equal(otPaySen("rest", 180, 8000, "daily"), 8000);
  assert.equal(otPaySen("rest", 300, 8000, "daily"), 16_000);
});
