CREATE TABLE "advance" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"amount_sen" integer NOT NULL,
	"monthly_sen" integer NOT NULL,
	"given_on" date NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payrun" (
	"month" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"finalised_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payslip" (
	"id" serial PRIMARY KEY NOT NULL,
	"month" text NOT NULL,
	"user_id" text NOT NULL,
	"pay_type" text NOT NULL,
	"rate_sen" integer NOT NULL,
	"worked_half_days" integer DEFAULT 0 NOT NULL,
	"unpaid_half_days" integer DEFAULT 0 NOT NULL,
	"absent_half_days" integer DEFAULT 0 NOT NULL,
	"late_minutes" integer DEFAULT 0 NOT NULL,
	"claims_sen" integer DEFAULT 0 NOT NULL,
	"advance_sen" integer DEFAULT 0 NOT NULL,
	"pcb_sen" integer DEFAULT 0 NOT NULL,
	"basic_sen" integer NOT NULL,
	"unpaid_deduct_sen" integer NOT NULL,
	"late_deduct_sen" integer NOT NULL,
	"gross_sen" integer NOT NULL,
	"epf_ee" integer NOT NULL,
	"epf_er" integer NOT NULL,
	"socso_ee" integer NOT NULL,
	"socso_er" integer NOT NULL,
	"eis_ee" integer NOT NULL,
	"eis_er" integer NOT NULL,
	"skbbk_ee" integer NOT NULL,
	"net_sen" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "claim" ADD COLUMN "pay_month" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "position" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "pay_type" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "rate_sen" integer;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "citizenship" text DEFAULT 'citizen';--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "birth_date" date;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ic_no" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "epf_no" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "socso_no" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "tax_no" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "bank_name" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "bank_account" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "skbbk" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "advance" ADD CONSTRAINT "advance_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payslip" ADD CONSTRAINT "payslip_month_payrun_month_fk" FOREIGN KEY ("month") REFERENCES "public"."payrun"("month") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payslip" ADD CONSTRAINT "payslip_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "payslip_month_user" ON "payslip" USING btree ("month","user_id");