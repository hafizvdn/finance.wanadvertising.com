// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRinggit, formatRM, csvRow } from "./money.ts";

test("parseRinggit", () => {
  assert.equal(parseRinggit("12.50"), 1250);
  assert.equal(parseRinggit("7.5"), 750);
  assert.equal(parseRinggit("RM 1,200"), 120000);
  assert.equal(parseRinggit("0.01"), 1);
  assert.equal(parseRinggit("0"), null);
  assert.equal(parseRinggit("-5"), null);
  assert.equal(parseRinggit("1.234"), null);
  assert.equal(parseRinggit("abc"), null);
  assert.equal(parseRinggit(""), null);
});

test("formatRM", () => {
  assert.equal(formatRM(120050), "RM 1,200.50");
  assert.equal(formatRM(5), "RM 0.05");
});

test("csvRow quotes and defuses formulas", () => {
  assert.equal(csvRow(["a", 1, null]), '"a","1",""');
  assert.equal(csvRow(['say "hi"']), '"say ""hi"""');
  assert.equal(csvRow(["=HYPERLINK(1)"]), `"'=HYPERLINK(1)"`);
  assert.equal(csvRow([-5]), '"-5"'); // numbers are not formulas
});
