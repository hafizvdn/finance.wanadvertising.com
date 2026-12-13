// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { perkesoLine, perkesoProblem } from "./perkeso.ts";

// Positions are 1-based and inclusive in PERKESO's spec.
const at = (line, from, to) => line.slice(from - 1, to);

test("line matches the v2.1 field positions", () => {
  const line = perkesoLine("e1300001111g", "", "2026-06", {
    icOrSsfw: "760325-01-3456", name: "Abu bin Ali", wageSen: 820000,
    socsoEr: 10415, socsoEe: 2975, eisEr: 1190, eisEe: 1190, skbbkEe: 4465,
  });
  assert.equal(line.length, 278);
  assert.equal(at(line, 1, 12), "E1300001111G");
  assert.equal(at(line, 13, 32), " ".repeat(20));
  assert.equal(at(line, 33, 44), "760325013456");
  assert.equal(at(line, 45, 194).trimEnd(), "ABU BIN ALI");
  assert.equal(at(line, 195, 200), "062026");
  assert.equal(at(line, 201, 214), "        820000");
  assert.equal(at(line, 215, 220), " 10415");
  assert.equal(at(line, 221, 226), "  2975");
  assert.equal(at(line, 227, 232), "  1190");
  assert.equal(at(line, 233, 238), "  1190");
  assert.equal(at(line, 239, 244), "  4465");
  assert.equal(at(line, 245, 278), " ".repeat(34));
});

test("zero and small amounts are written like PERKESO's sample (0000, 0590)", () => {
  const line = perkesoLine("E1300001111G", "", "2026-06", {
    icOrSsfw: "A1234567", name: "Tin Tan Tun", wageSen: 500010, socsoEr: 8835, socsoEe: 2525, eisEr: 0, eisEe: 590, skbbkEe: 0,
  });
  assert.equal(at(line, 227, 232), "  0000");
  assert.equal(at(line, 233, 238), "  0590");
  assert.equal(at(line, 239, 244), "  0000");
});

test("accents and long names keep the line fixed-width", () => {
  const line = perkesoLine("E1300001111G", "", "2026-06", {
    icOrSsfw: "760325013456", name: "Zoë " + "x".repeat(200), wageSen: 1, socsoEr: 0, socsoEe: 0, eisEr: 0, eisEe: 0, skbbkEe: 0,
  });
  assert.equal(line.length, 278);
  assert.ok(at(line, 45, 194).startsWith("ZOE X"));
});

test("problems flagged before download", () => {
  assert.equal(perkesoProblem({ icOrSsfw: "", name: "Ali" }), "id");
  assert.equal(perkesoProblem({ icOrSsfw: "760325-01-3456", name: "Ali" }), null);
  assert.throws(() => perkesoLine("X", "", "2026-06", { icOrSsfw: "1", name: "A", wageSen: -1, socsoEr: 0, socsoEe: 0, eisEr: 0, eisEe: 0, skbbkEe: 0 }));
});
