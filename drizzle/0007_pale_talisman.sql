ALTER TABLE "account" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "advance" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "attendance" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_category" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "leave" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "leave_adjustment" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "login_failure" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "payrun" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "payslip" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "public_holiday" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "setting" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "verification" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "year_total" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "advance" ADD CONSTRAINT "advance_amounts" CHECK ("advance"."amount_sen" > 0 and "advance"."monthly_sen" > 0);--> statement-breakpoint
ALTER TABLE "claim" ADD CONSTRAINT "claim_amount" CHECK ("claim"."amount_sen" > 0);--> statement-breakpoint
ALTER TABLE "claim" ADD CONSTRAINT "claim_status" CHECK ("claim"."status" in ('pending', 'approved', 'rejected', 'paid'));--> statement-breakpoint
ALTER TABLE "leave" ADD CONSTRAINT "leave_dates" CHECK ("leave"."end_date" >= "leave"."start_date");--> statement-breakpoint
ALTER TABLE "leave" ADD CONSTRAINT "leave_half_days" CHECK ("leave"."half_days" > 0);--> statement-breakpoint
ALTER TABLE "leave" ADD CONSTRAINT "leave_half" CHECK ("leave"."half" in ('am', 'pm'));--> statement-breakpoint
ALTER TABLE "leave" ADD CONSTRAINT "leave_status" CHECK ("leave"."status" in ('pending', 'approved', 'rejected'));--> statement-breakpoint
ALTER TABLE "payrun" ADD CONSTRAINT "payrun_status" CHECK ("payrun"."status" in ('draft', 'final'));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_role" CHECK ("user"."role" in ('user', 'admin'));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_rate" CHECK ("user"."rate_sen" >= 0);