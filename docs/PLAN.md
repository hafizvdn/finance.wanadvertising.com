# finance.wanadvertising.com — Plan

Internal web app for Wan Advertising: claims + receipts, MC/leave, payroll, payslips.
Decided 2026-12-12. Built by Hafizuddin (developer) with Claude Code.

## People and roles

| Person | Role in app |
|---|---|
| Mom (handles finance) | **admin**: approves claims/leave, runs payroll |
| Hafizuddin (developer) | **admin** |
| Father (boss) | no account |
| Staff (< 20) | **staff**: sees only own claims, leave, payslips |

Only two roles: `staff`, `admin`.

## Stack

- TypeScript + Next.js (one app, front + back)
- Postgres on **Supabase free tier** (Singapore region)
- Files (receipts, MC) on **Cloudflare R2** (10 GB free, private, native to Workers) — changed from
  Supabase Storage during stage 1: 10× the free space and no extra service key.
- Drizzle ORM
- Better Auth, username + password. Roles stored as `user` (shown "Staf") and `admin`.
- Tailwind, mobile-first (staff use phones)
- **Bahasa Melayu default**, English toggle — a small dictionary in `lib/i18n.ts` (no i18n library)
- Hosting: **Cloudflare Workers** (via OpenNext), domain finance.wanadvertising.com
  - Not Vercel free: Hobby plan is non-commercial only.
- Budget: free tier.

Free-tier limits to watch:
- Supabase free pauses after 7 days of no activity (slow first load after).
- Photos compressed in the browser to ~1600px JPEG (~20–300 KB) before upload.
- Monthly backup of DB + files to Google Drive (LHDN wants records kept **7 years**).

## Login

- Username + password. Admin creates accounts.
- Forgot password → admin resets it in admin page. No email reset.

## Stages

1. **Claims** ✅ built 2026-12-12: login, staff list, submit claim with receipt photo, admin approve/reject, CSV export, mark "Paid".
2. **MC / leave** ✅ built 2026-12-13: apply, attach MC photo, admin approves, leave balances, public holidays.
3. **Payroll** 🟡 core built 2026-12-13: salary, EPF/SOCSO/EIS/SKBBK, unpaid leave/absence/lateness,
   advances, claims with salary, payslip (print → PDF), payment list, statutory summary.
   PCB auto-calculation ✅ 2026-12-13. Deadline reminders ✅ 2026-12-13. Attendance (generic CSV import) ✅ 2026-12-13.
   - **UI/UX pass** ✅ 2026-12-13: phone bottom tab bar, admin "Urus" hub (`/manage`), 44px touch targets, focus rings.
4. **Year end + filing**: Borang EA, Borang E, official portal upload files, reports. Later: OCR, clock-in.
   Built 2026-12-13: **Borang EA** (`/payslips/ea/[year]`, staff see their own after the year ends; admin any time,
   marked draft) and **Borang E summary + CP8D CSV** (`/admin/ea`). Totals = final payslips + `year_total` rows that
   admin types for months run outside the app (all of 2026, or months before in-app payroll starts); those rows also
   count in PCB year-to-date and the payslip's YTD. Claims (reimbursements) are not income. Benefits in kind,
   accommodation and zakat aren't tracked (0). CP8D is a table for keying in, not LHDN's fixed-format file.
   Still to do: monthly portal upload files (need each portal's official file spec), check the EA layout and
   CP8D columns against that year's official LHDN forms.

**Target: payroll live for January 2027 salary** (paid 1–7 Feb 2027).

## WhatsApp

No WhatsApp API. After submitting a claim/leave, staff tap a button → opens WhatsApp
(`wa.me` link) with a pre-filled message to Mom's number → staff press send themselves.
Free, no Meta setup.

## Claims (stage 1)

- Categories (admin can edit): **Tol, Makan, Minyak, Barang Syarikat**.
- Receipt photo **compulsory**, except Tol (TNG statement screenshot or a note is OK).
- No limits per category in v1. Admin approves every claim.
- Future idea: company TNG card for tolls.
- Before payroll exists: admin marks claim "Paid" after manual transfer.
- After payroll exists: approved claims paid **with salary** as line "Tuntutan / Reimbursement",
  **outside gross pay** → no EPF/SOCSO/EIS/PCB on it (genuine business expense with receipt).
- OCR: later, as "suggest amount/date/merchant, staff confirms".

## MC / Leave (stage 2)

Employment Act minimums as default; admin can add or remove days per staff with an adjustment.

| Type | Entitlement |
|---|---|
| Annual | 8 / 12 / 16 days (< 2 yrs / 2–5 yrs / 5+ yrs service) |
| Sick (MC) | 14 / 18 / 22 days |
| Hospitalisation | 60 days |
| Maternity | 98 days |
| Paternity | 7 days |
| Unpaid, emergency | as approved |

Decided while building (2026-12-13):
- **Work week**: Sun–Thu full day, **Sat half day**, Fri off. Public holidays (admin enters
  them under *Cuti Umum*) are not counted. Maternity/paternity count calendar days.
- **Half-day leave**: allowed for a single day (pagi / petang). Stored as half-days.
- **Emergency leave** is taken from the annual balance. Sick leave also counts against the
  60-day hospitalisation total.
- **Annual leave in the joining year** is pro rata; the joining month counts as a full month.
  Needs each staff's *join date* (set on the Staf page); without it, the < 2 yrs rate is used.
- **Carry-over**: unused annual leave carries to the next year, up to a max set by admin
  (default **5 days**). Starts counting from 2027 — balances before that are entered by hand.
- **Admin adjustments** (e.g. "+3, baki 2026") replace per-staff entitlement editing.
- **Rules enforced on apply**: balance (pending requests count), no overlap with own
  pending/approved leave, MC required for sick/hospital, no leave spanning two years.
- Admin approves or rejects; no edit after approval (reject + reapply instead).

## Payroll (stage 3)

### Pay calendar
- Wage period = calendar month. Payday = **1st–7th of next month**
  (Employment Act: wages paid within 7 days after the wage period ends).
- **Cut-off = last day of the month**: claims, leave, advances approved by then go into
  that month's salary. Anything later → next month.
- Mom runs payroll on the 1st–3rd, transfers by the 7th.

### Staff types
- Monthly-rated and daily-rated staff.

### Earnings
- Basic (monthly salary, or days worked × daily rate)
- Tuntutan / claims (non-taxable, outside gross)
- OT ✅ 2026-12-14 (`lib/overtime.ts`): closing Sun-Thu 18:00, Sat 13:30, Fri rest day. Late sign-outs are only
  **suggested** ("OT?", whole half-hours, sign-out after midnight counts for the same day); the admin confirms real OT
  per day on the staff's attendance page (staff tell her), and only confirmed OT is paid. A decision made while that
  month's payroll is a draft recalculates the staff's draft payslip at once (typed values on the row are kept); saving
  a draft row also takes OT fresh from attendance. Final runs never change. Employment Act rates, hourly =
  daily ÷ 8: normal day 1.5×; rest day ½ day / 1 day (daily-rated 1 / 2 days) + 2× beyond 8 h; public holiday 2 days
  + 3× beyond 8 h. Applied to all staff (the Act requires it only up to RM4,000/month). OT is in gross, SOCSO, EIS,
  PCB and EA, but **not EPF wages** (the KWSP file, when built, must use gross − OT).
- Skylift OT ✅ 2026-12-16 (`/skylift`): operators (staff profile tick) tap Mula/Tamat at the job, often after hours.
  Finished jobs join the fingerprint span for the "OT?" suggestion (overlap counted once), and the admin confirms
  as usual. A day with a skylift job but no punches can still get OT; it doesn't count as a day worked.

### Deductions (Employment Act, private sector)

| Item | Monthly-rated | Daily-rated |
|---|---|---|
| Daily rate | salary ÷ 26 | agreed daily rate |
| Absent / unpaid leave | days × daily rate | not paid for that day |
| Lateness | minutes late × (daily rate ÷ daily hours ÷ 60), proportional only, no fines | same |
| Salary advance | admin records advance + monthly repayment; app tracks balance; no interest | same |

- Lateness grace period: one setting (e.g. first 10 minutes free).

### Statutory (all mandatory)

| | Notes |
|---|---|
| EPF (KWSP) | Malaysians 11% employee / 13% employer (12% if wage > RM5,000). Foreign workers 2% + 2%. |
| SOCSO (PERKESO) | Table by wage band, ceiling RM6,000. Age 60+: employment injury only. |
| EIS (SIP) | 0.2% + 0.2%, ceiling RM6,000, Malaysians/PR 18–60 only. |
| PCB / MTD | Monthly income tax. App calculates; admin can override. Uses YTD figures. |
| HRD Corp | Only if 10+ Malaysian staff. Check. |

**Checked 2026-12-13** (built into `lib/statutory.ts`, tests in `lib/statutory.test.mjs`):
- SOCSO, EIS, SKBBK: matched row by row against PERKESO's official PDFs.
- EPF: Third Schedule as published by three payroll sites (they agree); kwsp.gov.my blocks
  automated reads → **check a few rows on KWSP's site once**.
- **New since the plan: SKBBK / Lindung 24 Jam** (from 1 June 2026), employee-only 0.75% on
  SOCSO bands, max RM44.65. Default on for every staff; untick on the profile only if the staff
  formally opted out. Rate steps to 1.00% in June 2028 → table must be updated then.
- Foreign workers: EPF 2% + 2%, SOCSO employer-only (Category 2), no EIS.
- Age 60+: EPF citizen 0% / employer 4%, SOCSO employer-only, no EIS.

Built decisions:
- **PCB is auto-calculated** (2026-12-13) in `lib/pcb.ts` from LHDN's *Specification for MTD
  Calculations Using Computerized Calculation for 2026* (normal remuneration formula, Table 1,
  2-decimal truncation, round up to 5 sen, under RM10 not deducted). Tested against the spec's
  Exhibit 5 example (RM5,500, category 3, 3 children → RM110.00 Jan and Feb).
  Inputs: staff profile PCB category (1/2/3) + qualifying children; YTD from **finalised** payslips
  earlier in the same year. Admin can type an override per payslip; blank = auto.
  **TP1 reliefs and zakat** ✅ 2026-12-15 (`lib/tax.ts`, `/admin/tax`): admin keys in each staff's TP1 per
  deduction month; item and group limits from Borang TP1 (1/2026) (C1 RM8,000 · C3 RM7,000 · C4 RM10,000 ·
  C5 RM2,500 · C11 RM7,000 incl. mandatory EPF · C14 RM350 · C16 RM7,000/RM5,000 …) are applied to the running
  total and feed ΣLP / LP1; zakat (D1a) feeds Z and comes off the net MTD. The same page shows a yearly tax
  estimate per staff (final payslips + months outside the app + remaining months at the last payslip) against PCB.
  Not modelled (override instead): D1b Umrah levy, disability reliefs, higher child reliefs,
  bonus/additional remuneration, previous employer's YTD, non-residents (30% flat).
  Months must be finalised in order, or the next month's YTD is short.
  Year-to-date is added up in one place (`lib/ea-data.ts` `yearTotals`) for PCB, payslips, EA/E and the tax estimate.
  `year_total` (months outside the app) is one row per staff per year and always counts whole, so it must only
  cover months before the first month run in the app (true for 2026 → app from January 2027).
- Days worked (daily-rated), absence and late minutes are typed in on the payroll screen
  until the fingerprint import exists. Unpaid leave comes from approved leave automatically.
- Lateness uses 8 working hours per day (`HOURS_PER_DAY` in `lib/payroll.ts`).
- Flow: Start (draft, from current leave/claims/advances) → edit rows → Finalise (locks;
  claims marked paid) or Start Over. Staff only see finalised payslips.
- Payslip PDF = browser "Save as PDF". Bank list is an on-screen table (CSV breaks long
  account numbers in Excel).

PCB inputs on staff profile (staff fill, admin verifies): IC, marital status, spouse working
or not, number of children, income tax number. Also: EPF no, SOCSO no, bank + account no.

### Attendance
- Fingerprint machine exists (brand: TBD). It exports → app **imports the file monthly**.
- Admin fixes "forgot to clock in" cases on screen (staff tell Mom when absent).
- Built 2026-12-13 (`lib/attendance.ts`, tests next to it; `/admin/attendance`): **generic CSV** for now
  (`username,date,in,out`, date as YYYY-MM-DD or DD/MM/YYYY) until the machine's own export is known; then add a converter.
- Hours: Sun-Thu 9:00-18:00, Sat 8:30-14:00, Fri rest (`START_MIN`). Lateness = minutes after start beyond the
  grace setting (`late_grace_min`, default 10), not counted on days with leave. No record on a working day
  that isn't covered by approved leave = absent. Days fixed by admin are marked edited and a re-import keeps them.
- *Mula Gaji* takes days worked (+ paid leave, for daily-rated), absence and late minutes from attendance for
  staff who have records that month; others stay 0 for the admin to type, as before.

### Outputs each month
- **Payslip PDF** (professional): company logo, name, SSM no, address, employer EPF/SOCSO no;
  staff name, IC, EPF no, position; month; earnings and deductions side by side; employer
  contributions; net pay bold; YTD totals; BM/English labels. Staff view + download in app.
- **Payment list** for Mom: name, bank, account no, net pay (manual online transfer).
- **Statutory summary table** for keying into each portal (stage 3).
  Official upload files per portal later (stage 4).

### Deadlines the app must remind about

| What | Where | Due |
|---|---|---|
| EPF | KWSP i-Akaun | 15th of next month |
| SOCSO + EIS | PERKESO ASSIST | 15th of next month |
| PCB | LHDN e-PCB Plus | 15th of next month |
| Borang EA to each staff | — | 28 Feb yearly |
| Borang E | LHDN | 31 Mar yearly |

Built 2026-12-13 (`lib/deadlines.ts`, tests in `lib/deadlines.test.mjs`): a *Tarikh Akhir* card for admins
on the home page and on *Urus*. Also reminds to **pay wages by the 7th** (Employment Act).
- Months count from the first payroll run in the app, so nothing shows before payroll starts in the app.
- Shows 7 days before (wages), 14 days before (EPF, SOCSO + EIS, PCB), 30 days before (EA, Borang E).
- Late items stay, in red, until the admin taps *Dah selesai*. Wages also clear when that month's run is finalised.
- Done marks are rows in `setting` with key `done:<kind>:<period>` (e.g. `done:epf:2027-01`), value = time + admin id.
  No new table, so no migration. No undo button yet (delete the row to bring a reminder back).
- In-app only: no email or WhatsApp push. Due dates are not moved for weekends or public holidays.

## Privacy / security

- Receipt, MC, payslip files in **private** storage; only owner + admin can open.
- IC and salary visible only to that staff member and admins.

## Open items (for Hafizuddin / Mom)

- [ ] Ask Mom: does the company have an LHDN employer "E" number, and is PCB paid monthly?
      If PCB was owed and not deducted, the company is liable → may need back payments.
- [ ] Confirm EPF/SOCSO/EIS are paid monthly, and get employer numbers.
- [x] Fingerprint export: "Card Report" (.xls, 3 staff per page). Import built 2026-12-14 from screenshots of the Nov 2026 report; **check it against the real file on first upload.**
- [ ] Company logo, SSM number, address for payslip.
- [ ] Verify statutory rates, deadlines, reimbursement tax treatment with LHDN or a tax agent once.
- [ ] Mom's WhatsApp number for the button.

## Risks

- **No accountant**: the app is the payroll compliance tool. A wrong PCB/EPF number costs real money.
  First payroll month: check each staff's PCB against LHDN's online PCB calculator.
- **Timeline**: Jan 2027 payroll is ~7 weeks away from this plan, with stages 1–3 to build.
  Fallback: run January payroll the old way, start in-app payroll later, and admin enters
  each staff's YTD totals once.
