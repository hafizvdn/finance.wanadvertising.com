import { test } from "node:test";
import assert from "node:assert/strict";
import { cardDaysToCsv, parseCardReport } from "./card-report.ts";

// A grid shaped like the machine's Card Report: blocks of 8 columns side by side, pages stacked.
const W = 8;
function page(staff, dayRows) {
  const rows = [
    ["Card Report"],
    ["Att. Date:", "2026-11-01 ~ 2026-11-30", "", "", "Tabulation:", "2026-12-01"],
    [], [], ["Att. Report"], ["Week Date", "On-duty", "Off-duty", "On-duty", "Off-duty", "Check-In", "Check-Out"],
  ];
  staff.forEach(([id, name], b) => {
    const o = b * W;
    rows[2][o] = "Dept."; rows[2][o + 1] = "WanAdvertising"; rows[2][o + 4] = "Name"; rows[2][o + 5] = name;
    rows[3][o] = "Date"; rows[3][o + 1] = "2026-11-01 ~ 2026-11-30"; rows[3][o + 4] = "ID"; rows[3][o + 5] = id;
  });
  for (const [label, ...cells] of dayRows) {
    const row = [];
    cells.forEach((slots, b) => { row[b * W] = label; slots.forEach((v, i) => { row[b * W + 1 + i] = v; }); });
    rows.push(row);
  }
  return rows.map((r) => Array.from({ length: Math.max(r.length, 1) }, (_, i) => r[i] ?? ""));
}

const grid = [
  ...page([["2604", "Adam"], ["2605", "Hisyam"]], [
    ["01 SUN", ["", "", "", "23:30"], ["09:00", "", "", "18:01"]],
    ["02 MON", ["Absent"], ["09:00", "", "", "18:09"]],
    ["17 TUE", ["", "", "", "22:38"], ["Absent"]],
    ["18 WED", ["01:46"], ["Absent"]],
    ["21 SAT", ["Absent"], ["08:37", "", "13:40", "21:01"]],
    ["22 SUN", ["Absent"], ["02:59", "09:35", "", "23:23"]],
    ["24 TUE", ["", "", "", "23:20"], ["09:14", "", "", "18:25"]],
    ["25 WED", ["00:37", "09:23"], ["09:03", "", "", "18:54"]],
  ]),
  ...page([["2303", "Pokmie"]], [
    ["08 SUN", ["09:09", "13:08", "14:12", "18:01"]],
    ["14 SAT", ["08:52", "", "13:46"]],
  ]),
];

const { staff, days } = parseCardReport(grid);
const day = (id, date) => days.find((d) => d.machineId === id && d.date === date);

test("finds each staff's machine ID and name, across pages", () => {
  assert.deepEqual(staff, [
    { machineId: "2604", name: "Adam" }, { machineId: "2605", name: "Hisyam" }, { machineId: "2303", name: "Pokmie" },
  ]);
});

test("first punch is in, last is out; lunch punches in between are ignored", () => {
  assert.deepEqual(day("2605", "2026-11-01"), { machineId: "2605", date: "2026-11-01", inMin: 540, outMin: 1081 });
  assert.deepEqual(day("2303", "2026-11-08"), { machineId: "2303", date: "2026-11-08", inMin: 549, outMin: 1081 });
  assert.equal(day("2303", "2026-11-14").outMin, 826); // Saturday 13:46
});

test("Absent days have no record", () => {
  assert.equal(day("2604", "2026-11-02"), undefined);
});

test("a lone evening punch is a sign-out; a lone morning punch is a sign-in", () => {
  assert.deepEqual(day("2604", "2026-11-01"), { machineId: "2604", date: "2026-11-01", inMin: null, outMin: 1410 });
  assert.deepEqual(day("2604", "2026-11-25"), { machineId: "2604", date: "2026-11-25", inMin: 563, outMin: null });
});

test("a punch after midnight becomes the previous day's sign-out", () => {
  assert.equal(day("2604", "2026-11-17").outMin, 106); // 01:46 on the 18th
  assert.equal(day("2604", "2026-11-18"), undefined); // nothing else that day
  assert.equal(day("2604", "2026-11-24").outMin, 37); // 00:37 on the 25th
  assert.deepEqual(day("2605", "2026-11-21"), { machineId: "2605", date: "2026-11-21", inMin: 517, outMin: 179 }); // out 02:59
  assert.deepEqual(day("2605", "2026-11-22"), { machineId: "2605", date: "2026-11-22", inMin: 575, outMin: 1403 });
});

test("no period found -> nothing", () => {
  assert.deepEqual(parseCardReport([["hello"]]), { staff: [], days: [] });
});

test("CSV rows use the machine ID as the key", () => {
  assert.equal(cardDaysToCsv([{ machineId: "2604", date: "2026-11-01", inMin: null, outMin: 1410 }]), "2604,2026-11-01,,23:30");
});
