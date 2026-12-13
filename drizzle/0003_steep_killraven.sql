ALTER TABLE "payslip" ADD COLUMN "pcb_manual" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "pcb_category" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "children" integer DEFAULT 0 NOT NULL;