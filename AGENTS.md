<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project guide (read before changing anything)

Internal finance app for **Wan Advertising** (Malaysia, ~20 staff): receipt claims, MC/leave, payroll and payslips.
Staff use it on phones; one admin uses phone + desktop. UI is **Bahasa Melayu by default** with an EN toggle.

- **Why things are the way they are:** [docs/PLAN.md](docs/PLAN.md) (decisions, statutory rules, open items, risks). Read the section for the area you touch.
- **How to run:** [README.md](README.md). **Deploy:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). **Tables, ERD, DB rules:** [docs/DATABASE.md](docs/DATABASE.md).
- **Status (2026-12-13):** stages 1 claims ✅, 2 MC/leave ✅, 3 payroll core ✅ (PCB auto-calc, deadline reminders, attendance CSV import; machine-specific import waits for a sample file), UI/UX pass ✅. Stage 4: Borang EA, Borang E summary + CP8D CSV ✅, PERKESO upload file ✅; KWSP and e-PCB Plus files need official specs. Deploy waits until all stages are done. Target: January 2027 payroll.

## Stack

Next.js 16.5 App Router (React 19, Server Components + Server Actions with `useActionState`), TypeScript, Tailwind v4,
Drizzle ORM + Postgres (postgres.js), Better Auth (username + admin plugins), Cloudflare Workers via OpenNext, R2 for files.
Local: Docker Postgres on **port 5434** (db `finance`, user/pass `wan`/`wan`). Prod: Supabase (transaction pooler) + Cloudflare.

## Where things live

| Area | Files |
|---|---|
| DB schema / migrations | `lib/schema.ts`, `drizzle/*.sql` (generated: `npm run db:generate`, then `npm run db:migrate`) |
| Auth | `lib/auth.ts` (`getSession`, `requireUser`, `requireAdmin`); roles `user` / `admin`; synthetic email `<username>@staff.local` |
| DB connection | `lib/db.ts` `getDb()`: one connection per request (Workers), `max:1, prepare:false` |
| Strings | `lib/i18n.ts`: `ms` dict is the source of truth, `en` must have the same keys; `getT()` server-side; `msDict` for WhatsApp text |
| Money | `lib/money.ts`: integers in **sen** everywhere; `formatRM`, `parseRinggit`, `csvRow` |
| Files (receipts, MC) | `lib/files.ts`: R2 binding `RECEIPTS`, keys `prefix/userId/uuid`, served only via owner-or-admin routes |
| Claims | `lib/actions.ts`, `app/claims/*`, `app/claim-list.tsx`, `app/admin/page.tsx`, `app/admin/export` (CSV) |
| Leave | `lib/leave.ts` (pure: `countHalfDays`, balances), `lib/leave-data.ts`, `lib/leave-actions.ts`, `app/leave/*`, `app/admin/leave`, `app/admin/holidays` |
| Payroll | `lib/statutory.ts` (EPF/SOCSO/EIS/SKBBK tables), `lib/pcb.ts` (LHDN 2026 MTD formula), `lib/payroll.ts` (pure `computePay`), `lib/payslip-calc.ts` (pure `calcPayslip`: one staff's payslip row from loaded inputs, used by start, save and OT decisions), `lib/overtime.ts` (OT suggestion + Employment Act OT pay; OT not in EPF wages), `lib/payroll-data.ts` (`payrollInputs` loads them, `recalcDraftPayslip`), `lib/payroll-actions.ts`, `app/admin/payroll/*`, `app/admin/staff/[id]` (pay profile, advances), `app/payslips/*` |
| Layout / UI kit | **shadcn/ui** (radix-nova style) in `components/ui/*` — Button, Input, Label, Card, Badge, Textarea, Select, Popover, Calendar, Skeleton, Checkbox, Alert. Add more with `npx shadcn@latest add <name>` (answer **no** when it offers to overwrite `button.tsx`: ours has the 44px sizes). Theme tokens in `app/globals.css` (themes: light, meadow, brutal, dark, grass; cookie `theme`, list in `lib/i18n.ts` `THEMES`); `row-link` utility for list rows. `app/layout.tsx`, `app/nav.tsx` (floating tab bar on phones: round notch over the active tab with a pop-up circle that can be held and dragged to another tab, CSS in globals.css; clears the home bar), `app/sidebar.tsx` (left sidebar on md+, admin sections too), `app/breadcrumbs.tsx` (md+, labels passed from layout), `app/manage/page.tsx` (admin hub), `app/ui.tsx` (`BackLink`, `EmptyState`), `app/icons.tsx` (inline Lucide paths) |
| Income tax (TP1) | `lib/tax.ts` (pure: TP1 items + 2026 limits, `allowedRelief`, `tp1ForMonth` for PCB, `scheduleTax`, `estimateYear`), `lib/tax-data.ts` (`tp1ByStaff`, `yearEstimates`), `lib/tax-actions.ts`, `tax_claim` table, `app/admin/tax/*` (list + per staff: claims, yearly estimate vs PCB). TP1 claims for a draft month need the payroll row saved again to recalculate PCB |
| Year end (EA / E) | `lib/ea.ts` (pure totals), `lib/ea-data.ts` `yearTotals` (the one YTD sum: PCB, payslip, EA, tax estimate), `lib/ea-actions.ts`, `year_total` table (months outside the app; also used by PCB YTD), `app/admin/ea/*` (summary, manual totals, CP8D CSV), `app/payslips/ea/[year]` (printable EA) |
| Portal upload files | `lib/perkeso.ts` (pure, PERKESO ASSIST combined SOCSO+EIS text file v2.1, 278-char fixed width), `lib/perkeso-data.ts`, `app/admin/payroll/[month]/perkeso` (final runs only). KWSP and e-PCB Plus files wait for official specs |
| Guide | `app/guide/content.ts` (BM + EN prose, kept out of `i18n.ts`), `app/guide/page.tsx`; admin section shown to admins only |
| Payslip PDF | `lib/payslip-data.ts` `loadPayslip` (shared by page and PDF, includes the access check), `lib/payslip-pdf.ts` (pdf-lib, Helvetica, WinAnsi text via `pdfSafe`), `app/payslips/[id]/pdf` |
| Profile pictures | `user.image` = R2 key (`avatars/…`), `setAvatar` in `lib/actions.ts`, `app/avatars/[id]` (owner or admin, cached by `?v=`), `app/avatar.tsx` `UserAvatar`, `app/avatar-form.tsx`, `/profile` |
| Attendance | `lib/attendance.ts` (pure: CSV parse, `summariseMonth`), `lib/card-report.ts` (pure: fingerprint machine "Card Report" grid → days; the .xls is read in the browser with SheetJS in `import-form.tsx`, never on the server; staff matched by `user.machine_id`), `lib/attendance-data.ts`, `lib/attendance-actions.ts`, `app/admin/attendance/*`; feeds `startPayrun`. Reconciliation (`lib/reconcile.ts` pure flags, `lib/reconcile-data.ts`, `/admin/attendance/reconcile`): fingerprint beside skylift times, Lulus/Ubah/Tolak write the same `attendance.ot_min` as the staff page (one approval path); `ot_min` 0 = checked, no OT; null = not checked yet. The payroll draft warns while days are unchecked |
| Skylift jobs | `lib/skylift.ts` (pure: Malaysia clock, manual entry checks), `lib/skylift-data.ts`, `lib/skylift-actions.ts`, `app/skylift/*` (operators tap Mula/Tamat; admin sees who is working and every job). Operators are `user.skylift_operator` (staff profile). Finished jobs are merged with the punch span in `summariseMonth` (`suggestOtFromSpans`, overlaps count once); OT is still confirmed per day on the attendance page, and a day with only a skylift job gets an OT-only attendance row (no in/out) |
| Deadline reminders | `lib/deadlines.ts` (pure dates + window), `lib/deadline-data.ts`, `lib/deadline-actions.ts`, `app/deadline-banner.tsx` (on `/` for admins and `/manage`); done marks are `setting` rows `done:<kind>:<period>` |
| Backups | `lib/backup.ts` (Drizzle dump/restore, parents-first table order, skips sessions), `custom-worker.ts` (wrangler `main`: OpenNext fetch + nightly cron → R2 `backups/`, keeps 30), `scripts/backup.mjs` / `scripts/restore.mjs` (`npm run backup`, `npm run restore -- <file>`). New tables are included automatically |
| First admin + categories | `scripts/setup.mjs` → `npm run setup -- <user> <pass> "<Full Name>"` |

## Rules that are easy to break

- **Money is integer sen, leave is integer half-days.** Never store floats.
- **New tables get `.enableRLS()`** in `lib/schema.ts` (Supabase's public API must see no rows), and status columns get a `check()`. Multi-step writes that must all happen go in `db.transaction` (see docs/DATABASE.md).
- **No public auth route.** Better Auth is called only server-side (`getAuth().api.*` in server actions). Don't add `app/api/auth/[...all]`: it would let staff edit their own name, username and image.
- Uploads go through `validFile` (async; checks the real first bytes, `lib/file-type.ts`). Avatar keys are served only under `avatars/<id>/`.
- `proxy.ts` sets the CSP only; it does not check auth.
- **Every server action and file route checks auth itself** (`requireUser` / `requireAdmin`, and owner-or-admin for single records). Staff must never see another staff's claim, leave, MC, payslip, IC or salary. Wrong owner → `notFound()`, not 403.
- A `"use server"` file may export **only async actions**; shared constants and helpers go in `*-data.ts` or pure modules.
- Pure logic (`leave.ts`, `payroll.ts`, `statutory.ts`, `pcb.ts`, `tax.ts`, `money.ts`) has no DB or Next imports and has tests next to it (`*.test.mjs`, run with `npm test` = `node --test lib/`). Imports between `.ts` files in `lib/` that tests load use the explicit `.ts` extension.
- Statutory tables were checked row by row against official PERKESO PDFs; change them only with a source, and add a test row. EPF was checked only against third-party calculators.
- Payroll runs: `draft` can be edited or restarted; `final` is locked, marks included claims paid and counts advance repayments. Don't add edits to final runs.
- Add every new UI string to both `ms` and `en` in `lib/i18n.ts`.
- Use the shadcn components, not raw `<button>`/`<input>`/`<select>`. Their default sizes were raised to 44px (`h-11`) for phones; keep it that way. Link styled as a button: `<Button asChild><Link …/></Button>`. Selects: `FormSelect` (`app/form-select.tsx`, shadcn Select + hidden input, so it works in plain server-action forms; `""` options allowed). Loading states: `loading.tsx` re-exporting a shape from `app/skeletons.tsx`.
- No native `type="file"`, `type="date"`, `type="month"` or `<select>`: their text follows the browser language, not the BM/EN switch. Use `FileField` (`app/file-field.tsx`), `DateField` (`app/date-field.tsx`, needs `lang`), `MonthSelect` (`app/month-select.tsx`) and `FormSelect`. Photo uploads get a `SnapButton` (`app/snap-button.tsx`, camera on phones).
- Submit buttons of plain server-action forms (`<form action={serverAction}>`) are `SubmitButton` (`app/submit-button.tsx`): spinner and disabled while saving, then a "Disimpan/Saved" flash, labels from `SubmitLabels` in the layout. GET filter forms ("Tunjuk") and `useActionState` client forms keep `Button` with their own pending text.
- Radix `Checkbox` with `defaultChecked` inside a server-action form needs `key={String(value)}`, or React's post-submit form reset shows the old value.
- Phone-first: no wide tables on phone (use stacked rows), check at 375px width.
- Route types: after adding or renaming routes run `npx next typegen` before `npx tsc --noEmit`.

## Before you finish a change

```powershell
npm test
npx tsc --noEmit
npx eslint .
```

Then look at the page in a browser at phone width. Local test logins (local DB only): admin `testadmin` / `testpass123`, staff `ali` / `alipass123`.

## Windows / PowerShell gotchas (this machine)

- Paths with `[month]` or `[id]` are wildcards in PowerShell: use `-LiteralPath`, or `git --literal-pathspecs`.
- Pass SQL to psql through stdin: `'select 1;' | docker compose exec -T db psql -U wan -d finance`.
- Write commit messages to a file and use `git commit -F <file>`.
- Commit only when the user asks. There is no git remote yet.
