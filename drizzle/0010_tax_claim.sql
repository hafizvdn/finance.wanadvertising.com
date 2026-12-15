CREATE TABLE "tax_claim" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"month" text NOT NULL,
	"code" text NOT NULL,
	"amount_sen" integer NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tax_claim_amount" CHECK ("tax_claim"."amount_sen" > 0),
	CONSTRAINT "tax_claim_month" CHECK ("tax_claim"."month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
);
--> statement-breakpoint
ALTER TABLE "tax_claim" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "tax_claim" ADD CONSTRAINT "tax_claim_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tax_claim_user_month" ON "tax_claim" USING btree ("user_id","month");