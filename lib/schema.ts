import { boolean, date, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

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
});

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
});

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
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// --- App tables ---

export const claimCategory = pgTable("claim_category", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  receiptRequired: boolean("receipt_required").notNull().default(true),
  active: boolean("active").notNull().default(true),
});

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
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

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
});

/** Admin +/- days on top of the Employment Act default, e.g. "+3 baki 2026" or extra company leave. */
export const leaveAdjustment = pgTable("leave_adjustment", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  year: integer("year").notNull(),
  type: text("type").$type<import("./leave").LeaveType>().notNull(),
  halfDays: integer("half_days").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const publicHoliday = pgTable("public_holiday", {
  date: date("date").primaryKey(),
  name: text("name").notNull(),
});

/** Small key/value settings editable by admin (e.g. carry_over_max_days). */
export const setting = pgTable("setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
