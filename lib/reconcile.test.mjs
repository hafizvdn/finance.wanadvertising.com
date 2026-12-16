import { test } from "node:test";
import assert from "node:assert/strict";
import { minutesOutside, reconcileDay } from "./reconcile.ts";

const day = (over = {}) => ({
  date: "2026-12-16", expected: 2, leave: 0, paidLeave: 0, record: undefined, late: 0, status: "absent",
  otKind: "normal", otSuggest: 0, ot: 0, otDecided: false, skyliftMin: 0, punched: false, ...over,
});
const rec = (inMin, outMin, otMin = null) => ({ inMin, outMin, otMin });

test("minutesOutside counts time before the sign-in and after the sign-out", () => {
  assert.equal(minutesOutside({ startMin: 600, endMin: 700 }, 540, 1080), 0);
  assert.equal(minutesOutside({ startMin: 1080, endMin: 1260 }, 540, 1140), 120); // out 19:00, job to 21:00
  assert.equal(minutesOutside({ startMin: 480, endMin: 600 }, 540, 1080), 60); // job from 08:00, in 09:00
  assert.equal(minutesOutside({ startMin: 1380, endMin: 1470 }, 540, 30), 0); // out 00:30 next day covers it
});

test("a skylift job past the sign-out is flagged; a small drift is not", () => {
  const d = day({ record: rec(540, 1140), punched: true, otSuggest: 180 });
  const far = reconcileDay(d, [{ startMin: 1110, endMin: 1260, enteredLate: false }]);
  assert.deepEqual(far.flags, ["outside"]);
  assert.equal(far.outsideMin, 120);
  assert.equal(far.state, "pending");
  assert.deepEqual(reconcileDay(d, [{ startMin: 1110, endMin: 1160, enteredLate: false }]).flags, []);
});

test("skylift with no fingerprint, typed in later and still running are flagged", () => {
  const r = reconcileDay(day({ otSuggest: 330 }), [
    { startMin: 1140, endMin: 1470, enteredLate: true },
    { startMin: 1200, endMin: null, enteredLate: false },
  ]);
  assert.deepEqual(r.flags, ["noPunch", "late", "running"]);
});

test("one punch only is flagged when there is OT or skylift to check", () => {
  assert.deepEqual(reconcileDay(day({ record: rec(540, null), punched: true, otSuggest: 60 }), []).flags, ["onePunch"]);
  assert.equal(reconcileDay(day({ record: rec(540, null), punched: true }), []).show, false);
});

test("state: decided once the admin set OT (0 included), clear when nothing to pay or check", () => {
  assert.equal(reconcileDay(day({ record: rec(null, null, 0), otDecided: true, otSuggest: 120 }), []).state, "decided");
  const inHours = reconcileDay(day({ record: rec(540, 1080), punched: true }), [{ startMin: 600, endMin: 700, enteredLate: false }]);
  assert.equal(inHours.state, "clear");
  assert.equal(inHours.show, true);
  assert.equal(reconcileDay(day({ record: rec(540, 1080), punched: true }), []).show, false);
});
