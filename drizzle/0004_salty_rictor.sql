CREATE TABLE "attendance" (
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"in_min" integer,
	"out_min" integer,
	"edited" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_user_date" ON "attendance" USING btree ("user_id","date");