import { test } from "node:test";
import assert from "node:assert/strict";
import { epf, perkesoBand, statutory } from "./statutory.ts";

const RM = (x) => Math.round(x * 100);

test("EPF Part A rows (Third Schedule)", () => {
  const rows = [
    [500, 55, 65], [1000.01, 113, 133], [1700, 187, 221], [3000, 330, 390],
    [5000, 550, 650], [5050, 561, 612], [5200, 572, 624], [10000, 1100, 1200],
  ];
  for (const [wage, ee, er] of rows) assert.deepEqual(epf(RM(wage), "citizen", 30), { ee: RM(ee), er: RM(er) }, `RM${wage}`);
  assert.deepEqual(epf(RM(10), "citizen", 30), { ee: 0, er: 0 });
  // Above RM20,000: exact wage, rounded up to the ringgit. RM21,250 -> 2,337.50 -> 2,338 and 2,550.
  assert.deepEqual(epf(RM(21250), "citizen", 30), { ee: RM(2338), er: RM(2550) });
});

test("EPF foreign workers and age 60+", () => {
  assert.deepEqual(epf(RM(1750.5), "foreign", 30), { ee: RM(36), er: RM(36) }); // 2% of actual, 35.01 -> 36
  assert.deepEqual(epf(RM(3000), "citizen", 62), { ee: 0, er: RM(120) });
  assert.deepEqual(epf(RM(3000), "citizen", 75), { ee: 0, er: 0 });
});

test("PERKESO bands match the official PDFs", () => {
  // [wage RM, Cat1 ER, Cat1 EE, SKBBK, Cat2 ER, EIS] — rows copied from PERKESO's tables
  const rows = [
    [30, 0.40, 0.10, 0.20, 0.30, 0.05],
    [250, 4.35, 1.25, 1.85, 3.10, 0.50],
    [500, 7.85, 2.25, 3.35, 5.60, 0.90],
    [500.01, 9.65, 2.75, 4.15, 6.90, 1.10],
    [650, 11.35, 3.25, 4.85, 8.10, 1.30],
    [1050, 18.35, 5.25, 7.85, 13.10, 2.10],
    [1350, 23.65, 6.75, 10.15, 16.90, 2.70],
    [1700, 28.85, 8.25, 12.35, 20.60, 3.30],
    [2150, 37.65, 10.75, 16.15, 26.90, 4.30],
    [3000, 51.65, 14.75, 22.15, 36.90, 5.90],
    [3850, 67.35, 19.25, 28.85, 48.10, 7.70],
    [4250, 74.35, 21.25, 31.85, 53.10, 8.50],
    [5000, 86.65, 24.75, 37.15, 61.90, 9.90],
    [5450, 95.35, 27.25, 40.85, 68.10, 10.90],
    [5750, 100.65, 28.75, 43.15, 71.90, 11.50],
    [6000, 104.15, 29.75, 44.65, 74.40, 11.90],
    [9000, 104.15, 29.75, 44.65, 74.40, 11.90],
  ];
  for (const [w, er1, ee1, skbbk, er2, eis] of rows) {
    assert.deepEqual(perkesoBand(RM(w)), { er1: RM(er1), ee1: RM(ee1), skbbk: RM(skbbk), er2: RM(er2), eis: RM(eis) }, `RM${w}`);
  }
});

test("statutory picks the right category per staff", () => {
  const local = statutory({ wageSen: RM(1700), citizenship: "citizen", age: 30, skbbk: true });
  assert.deepEqual(local, { epfEe: RM(187), epfEr: RM(221), socsoEe: RM(8.25), socsoEr: RM(28.85), eisEe: RM(3.30), eisEr: RM(3.30), skbbkEe: RM(12.35) });
  const foreign = statutory({ wageSen: RM(1700), citizenship: "foreign", age: 30, skbbk: true });
  assert.deepEqual(foreign, { epfEe: RM(34), epfEr: RM(34), socsoEe: 0, socsoEr: RM(20.60), eisEe: 0, eisEr: 0, skbbkEe: RM(12.35) });
  const senior = statutory({ wageSen: RM(3000), citizenship: "citizen", age: 61, skbbk: false });
  assert.deepEqual(senior, { epfEe: 0, epfEr: RM(120), socsoEe: 0, socsoEr: RM(36.90), eisEe: 0, eisEr: 0, skbbkEe: 0 });
});
