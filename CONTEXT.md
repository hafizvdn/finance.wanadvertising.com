# Domain glossary

Terms used in code, docs and reviews. Keep it short; add a term when a module is named after it.

- **Payroll run** (`payrun`): one wage month, `draft` (editable, can be restarted) or `final` (locked; claims marked paid, advance repayments counted).
- **Payslip calculation** (`lib/payslip-calc.ts` `calcPayslip`): turns one staff member's loaded inputs for a month into a payslip row: days, OT pay, statutory contributions, PCB, net. The only place pay is assembled; inputs are loaded by `payrollInputs` (`lib/payroll-data.ts`).
- **Typed values**: what the admin entered on a draft payslip row (worked, unpaid, absent, late, advance, PCB). They win over attendance and leave when a draft row is recalculated. OT and claims are never typed.
- **Confirmed OT** (`attendance.ot_min`): overtime the admin approved for a day; only this is paid. `null` = not checked yet, `0` = checked, no OT. Deciding it recalculates the staff's draft payslip for that month.
- **Year-to-date (YTD)** (`lib/ea-data.ts` `yearTotals`): final payslips of the year plus `year_total` (months paid outside the app). Feeds PCB (months before), the payslip's YTD box (up to this month), Borang EA/E, CP8D and the tax estimate.
- **Claims reserved**: approved claims get `pay_month` when a run starts and stay fixed for that draft; later approvals go to the next month.
