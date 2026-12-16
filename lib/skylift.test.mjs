// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkJobEntry, endMinAt, fmtClock, fmtDuration, nowMY } from "./skylift.ts";

const at = (iso) => new Date(iso);

test("Malaysia time and Tamat across midnight", () => {
  assert.deepEqual(nowMY(at("2026-12-16T13:05:00Z")), { date: "2026-12-16", min: 21 * 60 + 5 });
  assert.deepEqual(nowMY(at("2026-12-16T16:30:00Z")), { date: "2026-12-17", min: 30 }); // 00:30 next day
  assert.equal(endMinAt("2026-12-16", at("2026-12-16T16:30:00Z")), 1470);
  assert.equal(endMinAt("2026-12-16", at("2026-12-16T12:00:00Z")), 1200);
});

test("labels", () => {
  assert.equal(fmtClock(1290), "21:30");
  assert.equal(fmtClock(1515), "01:15 (+1)");
  assert.equal(fmtDuration(195, "ms"), "3 j 15 min");
  assert.equal(fmtDuration(120, "en"), "2 h");
  assert.equal(fmtDuration(45, "ms"), "45 min");
});

test("typed-in job: checks", () => {
  const now = at("2026-12-16T14:00:00Z"); // 22:00 in Malaysia
  assert.deepEqual(checkJobEntry({ date: "2026-12-15", start: "20:00", end: "23:15" }, now),
    { ok: true, entry: { date: "2026-12-15", startMin: 1200, endMin: 1395 } });
  assert.deepEqual(checkJobEntry({ date: "2026-12-15", start: "22:00", end: "01:00" }, now),
    { ok: true, entry: { date: "2026-12-15", startMin: 1320, endMin: 1500 } }); // past midnight
  assert.deepEqual(checkJobEntry({ date: "2026-12-16", start: "20:00", end: "23:00" }, now), { ok: false, error: "future" });
  assert.deepEqual(checkJobEntry({ date: "2026-12-15", start: "", end: "23:00" }, now), { ok: false, error: "start" });
  assert.deepEqual(checkJobEntry({ date: "2026-12-15", start: "20:00", end: "25:00" }, now), { ok: false, error: "end" });
  assert.deepEqual(checkJobEntry({ date: "15/12/2026", start: "20:00", end: "23:00" }, now), { ok: false, error: "date" });
  assert.deepEqual(checkJobEntry({ date: "2026-12-15", start: "20:00", end: "23:00" }, now, [[1260, 1300]]), { ok: false, error: "overlap" });
  assert.equal(checkJobEntry({ date: "2026-12-15", start: "20:00", end: "23:00" }, now, [[1080, 1200]]).ok, true); // touching is fine
});
