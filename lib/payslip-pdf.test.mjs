// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { payslipPdf, pdfSafe } from "./payslip-pdf.ts";

test("pdfSafe keeps Latin-1 and swaps what Helvetica can't draw", () => {
  assert.equal(pdfSafe("Zoë − 5 × RM"), "Zoë - 5 × RM");
  assert.equal(pdfSafe("陈 Ali"), "? Ali");
});

test("builds a PDF, including a draft with a long label and a non-Latin name", async () => {
  const sen = (n) => n;
  const bytes = await payslipPdf({
    p: { month: "2026-11", grossSen: 300000, claimsSen: 5000, netSen: 262720, epfEr: 39000, socsoEr: 5165, eisEr: 590 },
    u: { name: "陈 Ali bin Abu", icNo: "900101-01-0001", position: null, epfNo: null, socsoNo: null, taxNo: null },
    c: { company_name: "Wan Advertising", company_ssm: "", company_address: "Jalan 1, Kuala Lumpur", company_epf: "", company_socso: "" },
    ytd: { grossSen: 300000, epfSen: 33000, socsoSen: 3690, eisSen: 590, pcbSen: 0, netSen: 262720 },
    earnings: [["Gaji Pokok / Basic Pay", sen(300000)]],
    deductions: [["Cuti Tanpa Gaji / Tidak Hadir · Unpaid Leave / Absence (2 hari) with a very long label that wraps", 20000]],
    statutoryRows: [["KWSP / EPF", 33000], ["PCB / MTD", 0]],
    final: false, year: "2026", monthLabel: "November 2026",
  });
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), "%PDF-");
  assert.ok(bytes.length > 1000);
});
