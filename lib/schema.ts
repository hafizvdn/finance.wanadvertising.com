import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// Every table has Row Level Security on with no policies. The app connects as the table owner, which RLS doesn't apply to,
// so nothing changes for it; Supabase's public Data API (anon/authenticated roles) is denied every row. Add .enableRLS() to new tables.

// --- Better Auth tables (core + username + admin plugins) ---

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(), // synthetic: <username>@staff.local, login is by username
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  username: text("username").unique(),
  role: text("role").notNull().default("user"), // "user" = staff, "admin"
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
  joinedOn: date("joined_on"), // for leave entitlement by years of service
  // Payroll profile (stage 3). Private: shown only to admins and the staff member.
  position: text("position"),
  payType: text("pay_type").$type<"monthly" | "daily">(),
  rateSen: integer("rate_sen"), // monthly salary or daily rate
  citizenship: text("citizenship").$type<"citizen" | "pr" | "foreign">().default("citizen"),
  birthDate: date("birth_date"),
  icNo: text("ic_no"),
  epfNo: text("epf_no"),
  socsoNo: text("socso_no"),
  taxNo: text("tax_no"),
  bankName: text("bank_name"),
  bankAccount: text("bank_account"),
  skbbk: boolean("skbbk").notNull().default(true), // Lindung 24 Jam; false only if the staff opted out
  pcbCategory: integer("pcb_category").$type<1 | 2 | 3>().notNull().default(1), // see lib/pcb.ts
  children: integer("children").notNull().default(0), // qualifying children for PCB relief
  machineId: text("machine_id"), // staff ID on the fingerprint machine (e.g. "2604"), links its Card Report to this user
  skyliftOperator: boolean("skylift_operator").notNull().default(false), // sees the Skylift page to log job times
}, (t) => [
  uniqueIndex("user_machine_id").on(t.machineId),
  check("user_role", sql`${t.role} in ('user', 'admin')`),
  check("user_rate", sql`${t.rateSen} >= 0`),
]).enableRLS();

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonated_by"),
}).enableRLS();

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}).enableRLS();

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}).enableRLS();

// --- App tables ---

export const claimCategory = pgTable("claim_category", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  receiptRequired: boolean("receipt_required").notNull().default(true),
  active: boolean("active").notNull().default(true),
}).enableRLS();

export type ClaimStatus = "pending" | "approved" | "rejected" | "paid";

export const claim = pgTable("claim", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  categoryId: integer("category_id").notNull().references(() => claimCategory.id),
  amountSen: integer("amount_sen").notNull(), // money in sen to avoid float errors
  spentOn: date("spent_on").notNull(),
  description: text("description").notNull(),
  receiptKey: text("receipt_key"), // R2 object key; null only for categories that allow no receipt
  receiptType: text("receipt_type"),
  status: text("status").$type<ClaimStatus>().notNull().default("pending"),
  reviewNote: text("review_note"),
  reviewedAt: timestamp("reviewed_at"),
  paidAt: timestamp("paid_at"),
  payMonth: text("pay_month"), // "2027-01" when reimbursed with that month's salary
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("claim_amount", sql`${t.amountSen} > 0`),
  check("claim_status", sql`${t.status} in ('pending', 'approved', 'rejected', 'paid')`),
]).enableRLS();

// --- Leave (stage 2) ---

export type LeaveStatus = "pending" | "approved" | "rejected";

export const leave = pgTable("leave", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  type: text("type").$type<import("./leave").LeaveType>().notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  half: text("half").$type<"am" | "pm">(), // half-day, single-day leave only
  halfDays: integer("half_days").notNull(), // length in half-days, fixed at submit time
  reason: text("reason").notNull(),
  docKey: text("doc_key"), // MC / medical document in R2
  docType: text("doc_type"),
  status: text("status").$type<LeaveStatus>().notNull().default("pending"),
  reviewNote: text("review_note"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("leave_dates", sql`${t.endDate} >= ${t.startDate}`),
  check("leave_half_days", sql`${t.halfDays} > 0`),
  check("leave_half", sql`${t.half} in ('am', 'pm')`),
  check("leave_status", sql`${t.status} in ('pending', 'approved', 'rejected')`),
]).enableRLS();

/** Admin +/- days on top of the Employment Act default, e.g. "+3 baki 2026" or extra company leave. */
export const leaveAdjustment = pgTable("leave_adjustment", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  year: integer("year").notNull(),
  type: text("type").$type<import("./leave").LeaveType>().notNull(),
  halfDays: integer("half_days").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}).enableRLS();

export const publicHoliday = pgTable("public_holiday", {
  date: date("date").primaryKey(),
  name: text("name").notNull(),
}).enableRLS();

// --- Payroll (stage 3) ---

/** Salary advance; repaid through payslip.advanceSen, so balance = amount − repayments on final payslips. */
export const advance = pgTable("advance", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  amountSen: integer("amount_sen").notNull(),
  monthlySen: integer("monthly_sen").notNull(), // planned repayment per month
  givenOn: date("given_on").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("advance_amounts", sql`${t.amountSen} > 0 and ${t.monthlySen} > 0`),
]).enableRLS();

export const payrun = pgTable("payrun", {
  month: text("month").primaryKey(), // "2027-01"
  status: text("status").$type<"draft" | "final">().notNull().default("draft"),
  finalisedAt: timestamp("finalised_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [check("payrun_status", sql`${t.status} in ('draft', 'final')`)]).enableRLS();

/** One staff's pay for one month. All figures stored, so a final payslip never changes when rates or profiles do. */
export const payslip = pgTable("payslip", {
  id: serial("id").primaryKey(),
  month: text("month").notNull().references(() => payrun.month, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id),
  // inputs
  payType: text("pay_type").$type<"monthly" | "daily">().notNull(),
  rateSen: integer("rate_sen").notNull(),
  workedHalfDays: integer("worked_half_days").notNull().default(0),
  unpaidHalfDays: integer("unpaid_half_days").notNull().default(0),
  absentHalfDays: integer("absent_half_days").notNull().default(0),
  lateMinutes: integer("late_minutes").notNull().default(0),
  claimsSen: integer("claims_sen").notNull().default(0),
  advanceSen: integer("advance_sen").notNull().default(0),
  pcbSen: integer("pcb_sen").notNull().default(0),
  pcbManual: boolean("pcb_manual").notNull().default(false), // admin typed the PCB; otherwise auto-calculated
  // results
  basicSen: integer("basic_sen").notNull(),
  unpaidDeductSen: integer("unpaid_deduct_sen").notNull(),
  lateDeductSen: integer("late_deduct_sen").notNull(),
  otSen: integer("ot_sen").notNull().default(0), // confirmed overtime pay (attendance.ot_min × Employment Act rates)
  grossSen: integer("gross_sen").notNull(),
  epfEe: integer("epf_ee").notNull(), epfEr: integer("epf_er").notNull(),
  socsoEe: integer("socso_ee").notNull(), socsoEr: integer("socso_er").notNull(),
  eisEe: integer("eis_ee").notNull(), eisEr: integer("eis_er").notNull(),
  skbbkEe: integer("skbbk_ee").notNull(),
  netSen: integer("net_sen").notNull(),
}, (t) => [uniqueIndex("payslip_month_user").on(t.month, t.userId)]).enableRLS();

/** Small key/value settings editable by admin (e.g. carry_over_max_days). */
export const setting = pgTable("setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
}).enableRLS();

// --- Attendance (stage 3) ---

/** One staff's clock-in/out for one day, imported from the fingerprint machine or fixed by admin. Times in minutes after midnight. */
export const attendance = pgTable("attendance", {
  userId: text("user_id").notNull().references(() => user.id),
  date: date("date").notNull(),
  inMin: integer("in_min"),
  outMin: integer("out_min"),
  edited: boolean("edited").notNull().default(false), // admin changed it by hand; a re-import won't overwrite it
  otMin: integer("ot_min"), // overtime the admin confirmed for this day; null = none. A re-import keeps it.
}, (t) => [
  uniqueIndex("attendance_user_date").on(t.userId, t.date),
  check("attendance_ot", sql`${t.otMin} is null or ${t.otMin} between 0 and 1440`),
]).enableRLS();

/**
 * Skylift jobs an operator worked, often after closing time. Logged with Mula/Tamat on /skylift (server clock) or typed in
 * later (entered_late). `date` is the Malaysia date the job started; minutes are after that day's midnight, and end_min may
 * pass 1440 for a job that runs past midnight, the same way an attendance sign-out after midnight belongs to its sign-in day.
 * The attendance page merges these with the punches to suggest OT; only OT the admin confirms there is paid.
 */
export const skyliftSession = pgTable("skylift_session", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  date: date("date").notNull(),
  startMin: integer("start_min").notNull(),
  endMin: integer("end_min"), // null while the job is running
  note: text("note"), // customer or place, in the operator's words
  enteredLate: boolean("entered_late").notNull().default(false),
  createdBy: text("created_by").notNull().references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("skylift_session_user_date").on(t.userId, t.date),
  uniqueIndex("skylift_session_one_running").on(t.userId).where(sql`${t.endMin} is null`), // one running job per operator
  check("skylift_session_start", sql`${t.startMin} between 0 and 1439`),
  check("skylift_session_end", sql`${t.endMin} is null or (${t.endMin} > ${t.startMin} and ${t.endMin} <= ${t.startMin} + 1440)`),
]).enableRLS();

// --- Year end (stage 4) ---

/**
 * Yearly totals for months NOT run in the app (e.g. all of 2026, or Jan-Mar if in-app payroll starts in April).
 * Added to final payslips for Borang EA / CP8D and to PCB's year-to-date. Employee shares only, in sen.
 */
export const yearTotal = pgTable("year_total", {
  userId: text("user_id").notNull().references(() => user.id),
  year: integer("year").notNull(),
  grossSen: integer("gross_sen").notNull().default(0),
  epfSen: integer("epf_sen").notNull().default(0),
  socsoSen: integer("socso_sen").notNull().default(0), // SOCSO + SKBBK, as on the payslip's YTD
  eisSen: integer("eis_sen").notNull().default(0),
  pcbSen: integer("pcb_sen").notNull().default(0),
}, (t) => [uniqueIndex("year_total_user_year").on(t.userId, t.year)]).enableRLS();

/**
 * TP1 claims (LHDN Borang TP1): extra reliefs and zakat a staff declared to the employer, entered by admin.
 * `month` is the payroll month the claim is deducted in (TP1 section F); limits are worked out in lib/tax.ts.
 */
export const taxClaim = pgTable("tax_claim", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  month: text("month").notNull(), // "2027-01"
  code: text("code").notNull(), // TP1 item, e.g. "C5b", or "D1a" for zakat
  amountSen: integer("amount_sen").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("tax_claim_user_month").on(t.userId, t.month),
  check("tax_claim_amount", sql`${t.amountSen} > 0`),
  check("tax_claim_month", sql`${t.month} ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'`),
]).enableRLS();

// Failed sign-ins, for the login limit in lib/login-limit.ts. key = "ip|username" or "ip". Rows older than a day are deleted.
export const loginFailure = pgTable("login_failure", {
  id: serial("id").primaryKey(),
  key: text("key").notNull(),
  at: timestamp("at").notNull().defaultNow(),
}, (t) => [index("login_failure_key_at").on(t.key, t.at)]).enableRLS();
