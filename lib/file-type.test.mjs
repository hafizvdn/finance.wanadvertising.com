// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { bytesMatchType } from "./file-type.ts";

const enc = (s) => new TextEncoder().encode(s);

test("real headers pass", () => {
  assert.ok(bytesMatchType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"));
  assert.ok(bytesMatchType(new Uint8Array([0x89, ...enc("PNG\r\n\x1a\n")]), "image/png"));
  assert.ok(bytesMatchType(enc("RIFF\0\0\0\0WEBPVP8 "), "image/webp"));
  assert.ok(bytesMatchType(enc("%PDF-1.7\n"), "application/pdf"));
});

test("disguised or unknown files fail", () => {
  assert.equal(bytesMatchType(enc("<html><script>"), "image/png"), false);
  assert.equal(bytesMatchType(enc("%PDF-1.7"), "image/jpeg"), false);
  assert.equal(bytesMatchType(enc("<svg"), "image/svg+xml"), false);
  assert.equal(bytesMatchType(new Uint8Array(), "application/pdf"), false);
});
