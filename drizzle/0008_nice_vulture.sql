ALTER TABLE "attendance" ADD COLUMN "ot_min" integer;--> statement-breakpoint
ALTER TABLE "payslip" ADD COLUMN "ot_sen" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_ot" CHECK ("attendance"."ot_min" is null or "attendance"."ot_min" between 0 and 1440);