CREATE TABLE "year_total" (
	"user_id" text NOT NULL,
	"year" integer NOT NULL,
	"gross_sen" integer DEFAULT 0 NOT NULL,
	"epf_sen" integer DEFAULT 0 NOT NULL,
	"socso_sen" integer DEFAULT 0 NOT NULL,
	"eis_sen" integer DEFAULT 0 NOT NULL,
	"pcb_sen" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "year_total" ADD CONSTRAINT "year_total_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "year_total_user_year" ON "year_total" USING btree ("user_id","year");