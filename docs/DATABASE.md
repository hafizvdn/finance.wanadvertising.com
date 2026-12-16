# Database

Postgres 17 (Supabase in production, Docker on port 5434 locally), accessed with Drizzle ORM through postgres.js.

- **Source of truth:** [`lib/schema.ts`](../lib/schema.ts). Migrations in [`drizzle/`](../drizzle) are generated from it.
- **Deployment and backups:** [DEPLOYMENT.md](DEPLOYMENT.md)

## Entity relationship diagram

Solid lines are real foreign keys. The dotted line (`claim.pay_month` → `payrun.month`) is an application-level
link with no foreign key: a claim is reserved for a month before that month's run is final.

```mermaid
erDiagram
    user ||--o{ session : "signs in with"
    user ||--o{ account : "password stored in"
    user ||--o{ claim : submits
    user ||--o{ leave : applies
    user ||--o{ leave_adjustment : "gets extra/less leave"
    user ||--o{ advance : borrows
    user ||--o{ payslip : "is paid by"
    user ||--o{ attendance : "clocks in"
    user ||--o{ skylift_session : "operates skylift"
    user ||--o{ year_total : "has outside-app totals"
    user ||--o{ tax_claim : "declares TP1"
    claim_category ||--o{ claim : classifies
    payrun ||--o{ payslip : "contains (cascade delete)"
    payrun |o..o{ claim : "reimburses (pay_month, no FK)"

    user {
        text id PK
        text username UK "login name"
        text email UK "synthetic <username>@staff.local"
        text name
        text role "user | admin (CHECK)"
        boolean banned "deactivated staff"
        text image "R2 key avatars/<id>/..."
        date joined_on "leave entitlement"
        text pay_type "monthly | daily"
        int rate_sen "salary or daily rate (CHECK >= 0)"
        text citizenship "citizen | pr | foreign"
        date birth_date
        text ic_no "private"
        text epf_no
        text socso_no
        text tax_no
        text bank_name
        text bank_account "private"
        boolean skbbk
        boolean skylift_operator "can log skylift jobs"
        int pcb_category "1 | 2 | 3"
        int children
    }
    session {
        text id PK
        text token UK
        text user_id FK
        timestamp expires_at
    }
    account {
        text id PK
        text user_id FK
        text provider_id "credential"
        text password "hash"
    }
    claim_category {
        serial id PK
        text name UK
        boolean receipt_required
        boolean active
    }
    claim {
        serial id PK
        text user_id FK
        int category_id FK
        int amount_sen "CHECK > 0"
        date spent_on
        text description
        text receipt_key "R2 key"
        text status "pending | approved | rejected | paid (CHECK)"
        timestamp reviewed_at
        timestamp paid_at
        text pay_month "YYYY-MM, soft link to payrun"
    }
    leave {
        serial id PK
        text user_id FK
        text type "annual | sick | ... (lib/leave.ts)"
        date start_date
        date end_date "CHECK >= start_date"
        text half "am | pm | null (CHECK)"
        int half_days "CHECK > 0, fixed at submit"
        text doc_key "R2 key, MC"
        text status "pending | approved | rejected (CHECK)"
    }
    leave_adjustment {
        serial id PK
        text user_id FK
        int year
        text type
        int half_days "+ or -"
        text note
    }
    public_holiday {
        date date PK
        text name
    }
    advance {
        serial id PK
        text user_id FK
        int amount_sen "CHECK > 0"
        int monthly_sen "CHECK > 0"
        date given_on
    }
    payrun {
        text month PK "YYYY-MM"
        text status "draft | final (CHECK)"
        timestamp finalised_at
    }
    payslip {
        serial id PK
        text month FK "UK with user_id"
        text user_id FK
        int rate_sen
        int worked_half_days
        int claims_sen
        int advance_sen
        int pcb_sen
        int gross_sen
        int epf_ee
        int socso_ee
        int eis_ee
        int net_sen
    }
    attendance {
        text user_id FK "UK with date"
        date date
        int in_min "minutes after midnight"
        int out_min
        boolean edited "admin fix, kept on re-import"
    }
    skylift_session {
        int id PK
        text user_id FK
        date date "Malaysia date the job started"
        int start_min "minutes after midnight"
        int end_min "null while running; may pass 1440"
        boolean entered_late "typed in, not tapped"
    }
    tax_claim {
        serial id PK
        text user_id FK
        text month "deduction month YYYY-MM"
        text code "TP1 item, D1a = zakat"
        int amount_sen
        text note
    }
    year_total {
        text user_id FK "UK with year"
        int year
        int gross_sen
        int epf_sen
        int socso_sen
        int eis_sen
        int pcb_sen
    }
    setting {
        text key PK
        text value
    }
    verification {
        text id PK
        text identifier
        text value
    }
    login_failure {
        serial id PK
        text key "ip|username or ip"
        timestamp at
    }
```

`payslip` has more columns than shown (every input and result is stored: unpaid/absent half-days, late minutes,
deductions, employer shares). See `lib/schema.ts`.

## Tables

| Table | What it holds | Written by | Notes |
|---|---|---|---|
| `user` | Staff and admins, with the private pay profile | Better Auth (`createUser`), `saveProfile`, `setAvatar` | Never deleted: deactivating sets `banned`, so history keeps its owner |
| `session` | Signed-in devices | Better Auth | 7 days, extended on use. Not backed up |
| `account` | Password hash per user | Better Auth | |
| `verification` | Better Auth tokens | Better Auth | Unused today. Not backed up |
| `claim_category` | Claim types and whether a receipt is required | Admin → Kategori | Turned off, never deleted |
| `claim` | Receipt claims | Staff submit, admin review, payroll pays | Only `pending` can be cancelled |
| `leave` | Leave and MC requests | Staff apply, admin review | `half_days` is fixed at submit, so later holiday changes don't alter old leave |
| `leave_adjustment` | Admin +/- leave per year and type | Admin → staff profile | |
| `public_holiday` | Holidays that leave and attendance skip | Admin → Cuti Umum | |
| `advance` | Salary advances | Admin → staff profile | Balance = amount − `advance_sen` on **final** payslips |
| `payrun` | One payroll month | Gaji → Mula | `draft` can be edited or restarted. `final` is locked |
| `payslip` | One staff's pay for one month | Payroll run | All figures stored, so a final payslip never changes later |
| `attendance` | Daily clock in/out, confirmed OT (`ot_min`) | CSV import, admin fixes and confirms OT | Times in minutes after midnight; `ot_min` null = not checked yet, 0 = checked, no OT (Tolak), > 0 = approved OT |
| `skylift_session` | One skylift job's start and finish, per operator | Operator taps Mula/Tamat on /skylift, or types it in later; admin can too | One running job per operator (partial unique index). Merged into the attendance OT suggestion; a day with only skylift OT has an attendance row with no in/out |
| `year_total` | Totals for months not run in the app | Admin → Borang EA | Used by Borang EA, CP8D and PCB year-to-date |
| `tax_claim` | TP1 reliefs and zakat a staff declared, per deduction month | Admin → Cukai | Feeds PCB (ΣLP, LP1, Z) and the yearly tax estimate; locked once that month's payroll is final |
| `setting` | Key/value settings | Admin | Company details, carry-over limit, late grace, deadline `done:` marks |
| `login_failure` | Failed sign-ins | Login | Rows older than a day are deleted. Not backed up |

Files (receipts, MC documents, avatars, backups) are in R2, not in the database. The tables store only the R2 key.

## Rules the schema enforces

- **Money is integer sen** (`*_sen`, `epf_ee` and others). RM 12.50 is `1250`. `integer` holds up to RM 21 million per value.
- **Leave and attendance days are integer half-days.** One day is `2`.
- **Months are text `YYYY-MM`** (`payrun.month`, `payslip.month`, `claim.pay_month`), which sort correctly as text.
- **Unique:** one payslip per staff per month, one attendance row per staff per day, one `year_total` per staff per year.
- **CHECK constraints** (migration `0007`): status values, positive amounts, `end_date >= start_date`,
  `half` is `am`/`pm`, role is `user`/`admin`. The app validates these first. The database is the last line of defence
  against a bug writing nonsense into payroll data.
- **Foreign keys** from every staff-owned table to `user`, with no cascade, because users are never deleted.
  `payslip → payrun` cascades, so restarting a draft run removes its payslips.
- **Timestamps** are `timestamp` (without time zone) holding **UTC**. Postgres and Workers both run in UTC, and
  postgres.js reads and writes them as UTC on any PC. Dates shown to people are converted to Malaysia time in the app.
- **Calendar dates** (`spent_on`, leave dates, `attendance.date`) are `date` and need no time zone.

## Transactions

Steps that must all happen or none run in one transaction (`db.transaction`):

| Action | Steps together |
|---|---|
| Start a payroll run (`startPayrun`) | create the run, insert payslips, reserve the claims (`pay_month`) |
| Restart a draft run (`restartPayrun`) | release the claims, delete the run (and its payslips) |
| Finalise a run (`finalisePayrun`) | mark the run `final`, mark its claims `paid` |
| Restore a backup (`lib/backup.ts`) | every table |

Inserting the `payrun` row also acts as a lock. If the button is clicked twice, or two admins start the same month,
the second insert finds the month taken and writes nothing.

## Security

- **Row Level Security is on for every table, with no policies.** The app connects as the table owner, and RLS
  doesn't apply to owners, so the app is unaffected. Supabase's public Data API (the `anon` and `authenticated` roles)
  gets zero rows from every table. Tested locally: a non-owner role saw 0 users while the app saw all of them.
  **Every new table needs `.enableRLS()`** in `lib/schema.ts`.
- The Data API should also be switched off in Supabase ([DEPLOYMENT.md](DEPLOYMENT.md#1-create-the-database-supabase)).
- Private columns (`ic_no`, `bank_account`, salaries, MC files) are protected by the app's access checks, plus
  Supabase's encryption at rest. They are not encrypted column by column. That would add key management for little
  gain, since the app has to read them to print payslips.
- Backups contain everything above. See [DEPLOYMENT.md](DEPLOYMENT.md#backups-and-restore).

## Connections

- **The Worker** uses Supabase's **transaction pooler** (port 6543) with `max: 1, prepare: false` (`lib/db.ts`):
  one connection per request, because Workers can't share sockets between requests, and no prepared statements,
  because the pooler doesn't keep them. Transactions work through the pooler.
- **Scripts on your PC** (migrate, setup, backup, restore) use the **session pooler** (port 5432).

## Indexes

Postgres doesn't index foreign keys automatically, and most of these tables have no index on `user_id`.
This is deliberate for now. With about 20 staff, the biggest tables grow by a few thousand rows a year
(claims, attendance), and Postgres scans that faster than it would use an index. The indexes that exist are the
unique ones above, plus `login_failure (key, at)`, which is checked on every sign-in.

Add indexes if the company grows past roughly 200 staff or a page gets slow. Start with `claim (user_id)`,
`leave (user_id)` and `attendance (date)`. Look first with `EXPLAIN ANALYZE` in the Supabase SQL editor.

## Changing the schema

1. Edit `lib/schema.ts`. New tables get `.enableRLS()`. Money is `integer` sen, statuses get a `check()`.
2. `npm run db:generate` and read the generated SQL in `drizzle/`.
3. `npm run db:migrate` locally, and test.
4. Production: migrate Supabase **before** deploying the code ([DEPLOYMENT.md](DEPLOYMENT.md#updating-the-app-later)).
   Add columns rather than renaming or dropping them in the same release.

New tables are included in backups automatically (`lib/backup.ts` reads the schema).
