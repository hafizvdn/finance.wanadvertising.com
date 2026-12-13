// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { getTableConfig } from "drizzle-orm/pg-core";
import { backupKey, expiredKeys, gunzipJson, gzipJson, reviveRows, tablesInOrder } from "./backup.ts";
import { claim, user } from "./schema.ts";

test("tables come parents first and skip short-lived ones", () => {
  const names = tablesInOrder().map((t) => getTableConfig(t).name);
  const before = (a, b) => assert.ok(names.indexOf(a) < names.indexOf(b), `${a} before ${b}`);
  before("user", "claim");
  before("claim_category", "claim");
  before("payrun", "payslip");
  before("user", "account");
  for (const skip of ["session", "verification", "login_failure"]) assert.ok(!names.includes(skip), skip);
  assert.ok(names.includes("year_total") && names.includes("setting"));
});

test("timestamps come back as Date, plain dates stay strings", () => {
  const [u] = reviveRows(user, [{ id: "x", createdAt: "2026-12-13T01:02:03.000Z" }]);
  assert.ok(u.createdAt instanceof Date);
  const [c] = reviveRows(claim, [{ id: 1, spentOn: "2026-12-01", createdAt: "2026-12-13T00:00:00.000Z" }]);
  assert.equal(c.spentOn, "2026-12-01");
  assert.ok(c.createdAt instanceof Date);
});

test("gzip round trip", async () => {
  const v = { a: [1, 2, "Ali bin Abu"], ic: "900101-11-1234" };
  assert.deepEqual(await gunzipJson(await gzipJson(v)), v);
});

test("keys by Malaysian date; keep the newest 30", () => {
  assert.equal(backupKey(new Date("2026-12-13T17:00:00Z")), "backups/2026-12-14.json.gz"); // 1am in KL
  const keys = Array.from({ length: 33 }, (_, i) => `backups/2026-11-${String(i + 1).padStart(2, "0")}.json.gz`);
  assert.deepEqual(expiredKeys(keys).sort(), keys.slice(0, 3));
});
