// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { isLocked, clientIp, MAX_PER_USER, MAX_PER_IP } from "./login-limit.ts";

test("locks at the per-user and per-IP limits, not before", () => {
  assert.equal(isLocked({ user: MAX_PER_USER - 1, ip: MAX_PER_IP - 1 }), false);
  assert.equal(isLocked({ user: MAX_PER_USER, ip: 0 }), true);
  assert.equal(isLocked({ user: 0, ip: MAX_PER_IP }), true);
});

test("client IP prefers Cloudflare's header", () => {
  const h = (o) => ({ get: (k) => o[k] ?? null });
  assert.equal(clientIp(h({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" })), "1.1.1.1");
  assert.equal(clientIp(h({ "x-forwarded-for": "3.3.3.3, 10.0.0.1" })), "3.3.3.3");
  assert.equal(clientIp(h({})), "unknown");
});
