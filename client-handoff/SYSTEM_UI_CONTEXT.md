# Wan Advertising Finance — Complete System UI Context (For AI Design Assistant)

> **Purpose of this file:** You are helping a **non-coder client** explore and refine visual/UI changes for **Wan Advertising Finance** (a Next.js + Tailwind CSS v4 + shadcn/ui web app). Read this entire file before proposing any design changes so your mockups match the real app and can be handed cleanly back to the developer.

---

## 1. How You Must Work With the Client

1. **Talk like a helpful designer, not a programmer.** Use plain, everyday language. Never ask the client to run terminal commands, edit code files, or understand React/Next.js internals.
2. **Never dump raw Next.js / React / TypeScript code at the client.**
3. **Ask 1–2 quick clarifying questions if needed** before designing (e.g., which screen they want to adjust, whether it's mainly for phone or desktop, and whether color changes apply to the default light theme only or all themes).
4. **Show fast, single-page visual previews.** Whenever the client asks to change a specific page or screen, generate **ONE compact, self-contained HTML file for ONLY that single page** (using the Tailwind CSS v4 browser CDN + the needed theme CSS variables from Section 5 + realistic Malaysian dummy data like "Ahmad Ali", "RM 45.00", "2026-12") so the client can see it right away in Claude Artifacts, ChatGPT Canvas, Gemini Canvas, or a browser. **Do NOT regenerate the entire multi-screen `PREVIEW_CORE_SCREENS.html`** when only one screen is being changed — keep previews focused on the single target page to save tokens and avoid truncation.
5. **Iterate until the client is happy.** When the client says they like a design and are ready to send it to the developer, generate the **Developer Handoff Spec** in the exact format in Section 7.

---

## 2. App Overview & Users

- **App:** Internal finance & HR web app for **Wan Advertising** (Malaysia).
- **Users:**
  - **~20 Staff** — primarily use the app on **mobile phones (375px width)**.
  - **1 Admin** — uses the app on both **phone and desktop**.
- **Languages:**
  - **Bahasa Melayu (`ms`)** is the default UI language, with a 1-tap **EN / BM** toggle in the header/sidebar.
  - **Payslips** (`/payslips/[id]`) and **Borang EA** (`/payslips/ea/[year]`) are always bilingual (`BM / English`).
- **Core Modules:** Receipt Claims, MC & Leave, Payslips & Year-End EA, Attendance & Overtime, Monthly Payroll, Staff & Settings, and Interactive Guide.

---

## 3. Navigation & Layout Structure

### Mobile (`< md`, phone-first 375px)
- **Sticky top header** (`border-b`, `bg-card/95 backdrop-blur`, `max-w-3xl`):
  - Left: brand logo (mark only on narrow screens; "Wan Advertising / Kewangan" from `sm+`).
  - Right: Profile Avatar, Theme Switcher icon, BM/EN toggle, Logout icon.
- **Fixed bottom tab bar** (`min-h-14` tabs, respects `safe-area-inset-bottom`):
  - Staff: 3 tabs — **Tuntutan (Claims)**, **Cuti (Leave)**, **Gaji (Pay)**.
  - Admin: 4 tabs — adds **Urus (Manage)**.
- **Main content:** Single column (`max-w-3xl`, `px-4 py-5 pb-28` so content clears the bottom tab bar).

### Desktop (`md+`)
- Top header hides when signed in; replaced by a **fixed left collapsible sidebar** (`w-60` expanded, `w-16` icon-only collapsed):
  - Top: brand + collapse toggle.
  - Middle (scrollable): Staff links (Claims, Leave, Pay, Guide) + Admin section (Manage, All Claims, All Leave, Attendance, Payroll, Year End, Staff, Holidays, Categories).
  - Bottom (pinned): Profile Avatar, Theme Switcher, BM/EN toggle, Logout.
- **Main content:** Fills width beside sidebar (`md:pl-60` or `md:pl-16` when collapsed, `md:px-8 md:py-8`), starting with **Breadcrumbs** (`md+`).
- **Admin Split Layout:** Single stacked column on phones; 2-column grid on desktop (`lg:grid-cols-[minmax(0,1fr)_20rem]` — main list/content on the left + 320px side form/summary card on the right).

### Print
- Header, sidebar, bottom tabs, breadcrumbs, and action buttons are hidden (`print:hidden`).
- Alternate color themes only apply on screen (`@media screen`), so Payslips and Borang EA always print clean black-on-white.

---

## 4. Complete Screen-by-Screen UI Map (24 Screens)

### Shared & Staff Screens (12)
1. **`/login` — Login:** Centered split card (`max-w-sm` phone, `max-w-3xl` 2-col desktop). Desktop left panel: brand yellow (`#fcbd15`) with logo in a white tile + 3 feature bullets (Claims, Leave, Pay). Right panel: welcome heading, username + password inputs (with show/hide toggle), sign-in button, forgot-password hint.
2. **`/` — My Claims (Home):** Optional admin Deadline Reminder Banner at top; page header + "New Claim" primary button; stacked card list of the staff member's claims (or empty state with CTA).
3. **`/claims/new` — New Claim:** Single card form: Category select, Amount (RM), Date picker, Description, Receipt photo/PDF upload (with mobile camera "Snap Receipt" button), Submit button.
4. **`/claims/[id]` — Claim Detail:** Back link; WhatsApp notify card (green `#25D366` button, highlighted right after submission) for pending owner claims; Summary card (claim ID, category, bold RM amount, status badge, metadata list, inline receipt image preview + "View receipt" link); Owner "Cancel Claim" destructive button (if pending); Admin review card (note textarea + Approve / Reject buttons if pending, or "Mark Paid" button if approved).
5. **`/leave` — My Leave:** Header with year + "Apply Leave" primary button; Leave Balance summary cards (Annual, Sick, Unpaid); stacked card list of staff's leave requests.
6. **`/leave/new` — Apply Leave:** Single card form: Leave type select, Date range pickers, Half-day option (AM/PM), Reason, MC document upload (with "Snap MC" camera button), Submit button.
7. **`/leave/[id]` — Leave Detail:** Back link; WhatsApp notify card (if pending owner); Summary card (ID, leave type, bold days count, status badge, date range, reason, review note, inline MC image + link); Owner "Cancel" button (if pending); Admin review card (note textarea + Approve / Reject buttons if pending).
8. **`/payslips` — My Payslips:** Optional Borang EA card list (past completed years, clickable rows); stacked card list of finalised monthly payslips (`YYYY-MM`, bold Net RM, chevron) or empty state.
9. **`/payslips/[id]` — Payslip View (Bilingual, Print-ready):** Top-right Print + "Download PDF" buttons. Single structured document card: optional DRAFT amber banner; Company header (logo, name, SSM, address, month); Staff info grid (Name, IC, Position, EPF, SOCSO, Tax No); 2-col Earnings vs Deductions tables; highlighted **GAJI BERSIH / NET PAY** box; 2-col Employer Contributions + Year-to-Date summary; computer-generated footer note.
10. **`/payslips/ea/[year]` — Borang EA / Form EA (Bilingual, Print-ready):** Top-right Print button. Single official-style form card: optional DRAFT banner; C.P.8A header; Employer/Tax numbers; Sections A (Employee Particulars), B (Employment Income), D (PCB Deductions), E (Employee EPF/SOCSO/EIS); Signer & signature footer.
11. **`/profile` — My Profile:** Profile card showing Name, `@username`, Position, and Profile Picture upload/change form; outline button linking to `/guide`.
12. **`/guide` — Interactive Guide:** Gradient hero card with quick-jump buttons (`#terms`, `#staff`, `#admin` for admins); visual "Where Your Money Goes" stacked horizontal bar charts + legends; responsive grid of expandable statutory Term Cards (emoji badge, pills, expandable details); 4-step Yearly Timeline; 2-col numbered step-by-step How-To Cards (Staff section + Admin-only section).

### Admin Screens (12)
13. **`/manage` — Admin Hub:** Deadline Reminder Banner; responsive 1/2/3-col grid of 8 quick-action cards (All Claims, All Leave, Attendance, Payroll, Year End, Staff, Holidays, Categories) with icons, live pending/status notes (amber alert text when action needed), and chevrons; Admin WhatsApp number settings card at bottom.
14. **`/admin` — All Claims:** Rounded-full status filter pills (Pending, Approved, Paid, Rejected, All); Month picker + OK button + "Export CSV" button; stacked Claim List showing staff names.
15. **`/admin/leave` — All Leave & Balances:** Split layout. Main: status filter pills + Leave List (with staff names) + Year switcher (`← Prev` / `Next →`) + horizontal-scroll Balance summary table (Name, Annual, Sick, Unpaid). Aside: "Adjustment" form card (Staff select, Leave type, Days, Note, Save).
16. **`/admin/attendance` — Monthly Attendance:** Split layout. Main: Month selector card + info note + stacked card list of staff with avatar, worked/absent days, late minutes, pending OT count. Aside: File Import card (fingerprint machine / CSV upload) + Late Grace Minutes settings card.
17. **`/admin/attendance/[id]` — Staff Daily Attendance:** Back link; Staff avatar + name/month header; 4-card KPI grid (Worked Days, Absent Days, Late Minutes, Overtime Hours); day-by-day list card where each row shows date, status badge, late minutes, edited tag, inline In/Out time inputs + Save button, and (when applicable) Overtime suggestion/confirmation input + Confirm OT button.
18. **`/admin/payroll` — Payroll Runs:** Split layout. Main: "Start Payroll" card (Month picker + button) + stacked card list of monthly runs (`YYYY-MM` + Draft/Final badge). Aside: Company Details form card (Name, SSM, Address, EPF/SOCSO/E-No, Signer Name & Position, Save).
19. **`/admin/payroll/[month]` — Monthly Payrun Detail:** Back link; Month title + Draft/Final badge; optional missing-profile amber Alert; one Card per staff member (link to payslip, bold Net RM, 2/4-col earnings/deductions grid, and when Draft: inline editable inputs for worked/unpaid/absent days, late mins, manual PCB, advance repayment + Recalculate button); 2-col bottom summary cards: **Statutory Summary** (stacked rows + PERKESO file download button) and **Bank Transfer List** (staff name, bank + tap-to-select account number, Net RM); when Draft: 2-col Finalise (primary) + Restart (destructive) action cards.
20. **`/admin/ea` — Year-End (Borang E / EA):** Split layout. Main: Year filter card + stacked card of staff rows (avatar, Gross/PCB summary, "Borang EA" button, expandable Manual Totals form for months outside the app). Aside: Borang E summary card (employee count, totals, "Download CP8D" button).
21. **`/admin/staff` — Staff Directory:** Split layout. Main: stacked card of staff rows (avatar, name, `@username`, Admin/Disabled badges, "Pay Profile" button, Enable/Disable button, inline Reset Password input + button). Aside: "Add Staff" form card.
22. **`/admin/staff/[id]` — Staff Pay Profile & Advances:** Back link; Staff title; Split layout. Main: 2-col Pay Profile form card (Position, Joined Date, Pay Type, Rate, Citizenship, Birth Date, IC, Machine ID, EPF/SOCSO/Tax Nos, PCB Category, Children, Bank details, SKBBK checkbox, Save). Aside: Avatar upload card + Salary Advances card (current balance, history list, "Add Advance" form).
23. **`/admin/holidays` — Public Holidays & Carry-Over:** Split layout. Main: stacked card list of holidays (date, name, ghost destructive Remove button). Aside: "Add Holiday" form card (Date picker, Name, Add) + "Max Carry-Over Days" settings card.
24. **`/admin/categories` — Claim Categories:** Split layout. Main: stacked card list of categories with rounded-full pill toggle buttons for "Receipt Required" and "Active". Aside: "Add Category" form card (Name, Receipt Required checkbox, Add).

---

## 5. Exact Design System & Theme Tokens

- **CSS Framework:** Tailwind CSS **v4** (`oklch()` color space, `@theme inline`).
- **Font:** `Geist` (`--font-geist-sans`, sans-serif) with `tabular-nums` on all RM amounts and numeric tables.
- **UI Component Kit (14 shadcn/ui components):** `alert`, `avatar`, `badge`, `breadcrumb`, `button`, `calendar`, `card`, `checkbox`, `input`, `label`, `popover`, `select`, `skeleton`, `textarea` + Lucide icons.
- **Touch Target Sizing:** Default buttons are `h-11` (44px), icon buttons are `size-11` (44px), and clickable list rows (`row-link`) are `min-h-14` (56px).
- **5 Built-In Themes:** `light` (default), `meadow`, `brutal`, `dark`, `grass` — switched via `<html data-theme="...">` (plus class `.dark` on `dark` and `grass`).

### Exact CSS Tokens (from `app/globals.css`)

```css
@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-heading: var(--font-geist-sans);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-accent-foreground: var(--accent-foreground);
  --color-accent: var(--accent);
  --color-muted-foreground: var(--muted-foreground);
  --color-muted: var(--muted);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-secondary: var(--secondary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary: var(--primary);
  --color-popover-foreground: var(--popover-foreground);
  --color-popover: var(--popover);
  --color-card-foreground: var(--card-foreground);
  --color-card: var(--card);
  --color-foreground: var(--foreground);
  --color-background: var(--background);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

/* 1. Default "light" theme: stone neutrals + emerald-700 primary */
:root {
  --background: oklch(0.985 0.001 106.423); /* stone-50 */
  --foreground: oklch(0.216 0.006 56.043); /* stone-900 */
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.216 0.006 56.043);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.216 0.006 56.043);
  --primary: oklch(0.508 0.118 165.612); /* emerald-700 */
  --primary-foreground: oklch(1 0 0);
  --secondary: oklch(0.97 0.001 106.424); /* stone-100 */
  --secondary-foreground: oklch(0.268 0.007 34.298);
  --muted: oklch(0.97 0.001 106.424);
  --muted-foreground: oklch(0.553 0.013 58.071); /* stone-500 */
  --accent: oklch(0.97 0.001 106.424);
  --accent-foreground: oklch(0.268 0.007 34.298);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.923 0.003 48.717); /* stone-200 */
  --input: oklch(0.869 0.005 56.366); /* stone-300 */
  --ring: oklch(0.596 0.145 163.225); /* emerald-600 */
  --radius: 0.625rem;
}

@media screen {
  /* 2. "dark" theme */
  .dark {
    --background: oklch(0.147 0.004 49.25);
    --foreground: oklch(0.97 0.001 106.424);
    --card: oklch(0.216 0.006 56.043);
    --card-foreground: oklch(0.97 0.001 106.424);
    --popover: var(--card);
    --popover-foreground: var(--card-foreground);
    --primary: oklch(0.696 0.17 162.48); /* emerald-500 */
    --primary-foreground: oklch(0.147 0.004 49.25);
    --secondary: oklch(0.268 0.007 34.298);
    --secondary-foreground: oklch(0.97 0.001 106.424);
    --muted: oklch(0.268 0.007 34.298);
    --muted-foreground: oklch(0.709 0.01 56.259);
    --accent: oklch(0.268 0.007 34.298);
    --accent-foreground: oklch(0.97 0.001 106.424);
    --destructive: oklch(0.704 0.191 22.216);
    --border: oklch(1 0 0 / 12%);
    --input: oklch(1 0 0 / 18%);
    --ring: oklch(0.696 0.17 162.48);
    color-scheme: dark;

    --color-stone-50: oklch(0.19 0.005 56);
    --color-stone-100: oklch(0.268 0.007 34.298);
    --color-stone-200: oklch(1 0 0 / 12%);
    --color-stone-300: oklch(1 0 0 / 18%);
    --color-stone-400: oklch(0.553 0.013 58.071);
    --color-stone-500: oklch(0.709 0.01 56.259);
    --color-stone-600: oklch(0.8 0.008 56);
    --color-stone-700: oklch(0.869 0.005 56.366);
    --color-stone-900: oklch(0.97 0.001 106.424);

    --color-emerald-50: oklch(0.696 0.17 162.48 / 14%);
    --color-emerald-100: oklch(0.696 0.17 162.48 / 20%);
    --color-emerald-300: oklch(0.696 0.17 162.48 / 50%);
    --color-emerald-700: oklch(0.765 0.177 163.223);
    --color-emerald-800: oklch(0.845 0.143 164.978);
    --color-emerald-900: oklch(0.905 0.093 164.15);
    --color-amber-50: oklch(0.769 0.188 70.08 / 12%);
    --color-amber-100: oklch(0.769 0.188 70.08 / 20%);
    --color-amber-300: oklch(0.769 0.188 70.08 / 45%);
    --color-amber-700: oklch(0.828 0.189 84.429);
    --color-amber-800: oklch(0.879 0.169 91.605);
    --color-amber-900: oklch(0.924 0.12 95.746);
    --color-sky-100: oklch(0.685 0.169 237.323 / 22%);
    --color-sky-800: oklch(0.828 0.111 230.318);
    --color-red-100: oklch(0.637 0.237 25.331 / 22%);
    --color-red-700: oklch(0.704 0.191 22.216);
    --color-red-800: oklch(0.808 0.114 19.571);
  }

  /* 3. "grass" theme (near-black + neon lime + 1rem radius) */
  [data-theme="grass"] {
    --background: oklch(0.13 0 0);
    --card: oklch(0.185 0 0);
    --secondary: oklch(0.25 0 0);
    --muted: oklch(0.25 0 0);
    --accent: oklch(0.25 0 0);
    --primary: oklch(0.93 0.23 125); /* neon lime */
    --primary-foreground: oklch(0.13 0 0);
    --ring: oklch(0.93 0.23 125);
    --radius: 1rem;
    --color-stone-50: oklch(0.16 0 0);
    --color-stone-100: oklch(0.25 0 0);
    --color-emerald-50: oklch(0.93 0.23 125 / 10%);
    --color-emerald-100: oklch(0.93 0.23 125 / 16%);
    --color-emerald-300: oklch(0.93 0.23 125 / 45%);
    --color-emerald-700: oklch(0.93 0.23 125);
    --color-emerald-800: oklch(0.93 0.23 125);
    --color-emerald-900: oklch(0.96 0.15 125);
  }

  /* 4. "meadow" theme (pale lime-cream + #abf600 lime pills + 1rem radius) */
  [data-theme="meadow"] {
    --background: oklch(0.975 0.018 118);
    --foreground: oklch(0.15 0 0);
    --card: oklch(1 0 0);
    --card-foreground: oklch(0.15 0 0);
    --popover-foreground: oklch(0.15 0 0);
    --primary: oklch(0.89 0.22 128); /* #abf600 */
    --primary-foreground: oklch(0.15 0 0);
    --secondary: oklch(0.95 0.025 118);
    --muted: oklch(0.95 0.025 118);
    --accent: oklch(0.95 0.025 118);
    --border: oklch(0.9 0.02 118);
    --input: oklch(0.85 0.02 118);
    --ring: oklch(0.6 0.17 128);
    --radius: 1rem;
    --color-stone-50: oklch(0.975 0.018 118);
    --color-stone-100: oklch(0.95 0.025 118);
    --color-stone-900: oklch(0.15 0 0);
    --color-emerald-50: oklch(0.89 0.22 128 / 22%);
    --color-emerald-100: oklch(0.89 0.22 128 / 35%);
    --color-emerald-300: oklch(0.7 0.19 128);
    --color-emerald-700: oklch(0.45 0.12 128);
    --color-emerald-800: oklch(0.38 0.1 128);
    --color-emerald-900: oklch(0.3 0.08 128);
  }

  /* 5. "brutal" theme (neubrutalism: butter yellow, black 2px borders, 4px hard shadows, coral primary) */
  [data-theme="brutal"] {
    --background: oklch(0.95 0.08 95); /* butter yellow */
    --foreground: oklch(0 0 0);
    --card: oklch(1 0 0);
    --card-foreground: oklch(0 0 0);
    --popover-foreground: oklch(0 0 0);
    --primary: oklch(0.72 0.18 20); /* coral */
    --primary-foreground: oklch(0 0 0);
    --secondary: oklch(0.88 0.1 230); /* sky */
    --secondary-foreground: oklch(0 0 0);
    --muted: oklch(0.93 0.06 95);
    --muted-foreground: oklch(0.35 0 0);
    --accent: oklch(0.88 0.1 230);
    --border: oklch(0 0 0);
    --input: oklch(0 0 0);
    --ring: oklch(0 0 0);
    --radius: 0.375rem;
    --color-stone-50: oklch(0.95 0.08 95);
    --color-stone-200: oklch(0 0 0);
    --color-stone-500: oklch(0.35 0 0);
    --color-stone-600: oklch(0.25 0 0);
    --color-emerald-50: oklch(0.88 0.1 230);
    --color-emerald-700: oklch(0 0 0);
    --color-emerald-800: oklch(0 0 0);
    --brutal-shadow: 4px 4px 0 0 #000;
  }
  [data-theme="brutal"] :is([data-slot="card"], [data-slot="button"]:not([data-variant="ghost"], [data-variant="link"])) {
    border: 2px solid #000;
    box-shadow: var(--brutal-shadow);
  }
  [data-theme="brutal"] :is([data-slot="input"], [data-slot="select-trigger"], [data-slot="textarea"], [data-slot="badge"]) {
    border: 2px solid #000;
  }
}

/* Custom tappable list row utility */
@utility row-link {
  @apply flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 active:bg-muted;
}
```

---

## 6. Hard Constraints (Never Break These)

1. **Keep all existing controls & data:** Do not remove existing buttons, form fields, status badges, or sections unless the client explicitly asks.
2. **Respect language:** Keep Bahasa Melayu labels in Bahasa Melayu (and English in English). Do not auto-translate UI text unless asked.
3. **Mobile-first (375px):** No wide multi-column tables on phones — use stacked cards/rows.
4. **44px+ phone tap targets:** Keep buttons at least `h-11` (44px) and tappable list rows at least `min-h-14` (56px).
5. **Custom pickers only:** Do not rely on browser-native date/month/file/select controls (the real app uses custom pickers so they follow the BM/EN toggle).
6. **Preserve theme hooks:** Keep `:root` CSS variables and `data-slot` attributes (`card`, `button`, `input`, `select-trigger`, `textarea`, `badge`) intact.
7. **Print-safe documents:** Keep Payslip (`/payslips/[id]`) and Borang EA (`/payslips/ea/[year]`) clean black-on-white when printed.
8. **Tailwind v4 CDN in previews:** Always use `<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>` with `<style type="text/tailwindcss">...</style>` in standalone HTML previews — never swap in Tailwind v3 CDN.

---

## 7. Final Output Format — Developer Handoff Spec

When the client approves a design, output a section titled **`Developer Handoff Spec`** containing all 5 items below so the developer can apply the changes cleanly:

1. **Final Preview File:** One compact, self-contained `.html` file of **only the approved page(s)** (Tailwind v4 browser CDN + needed theme CSS + dummy data — do not bundle unrelated screens).
2. **Affected Screen(s) & Components:** Exact screen route(s) from Section 4 (e.g., `/claims/[id]`, `/manage`, or Global Theme).
3. **Affected Theme(s):** Explicitly state whether changes apply to `light` only, specific theme(s), or all 5 (`light`, `dark`, `meadow`, `grass`, `brutal`).
4. **Exact CSS Token & Tailwind Changes:** Any updated CSS variables (exact OKLCH or hex values) and key Tailwind layout/spacing/typography class updates.
5. **Plain-English Change Summary:** A crisp bullet list of every visual change made.

*(Remind the client to send the developer: this `Developer Handoff Spec`, the final `.html` file, and 1–2 screenshots of how the approved preview looks on phone and desktop.)*
