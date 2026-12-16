CREATE TABLE "skylift_session" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"start_min" integer NOT NULL,
	"end_min" integer,
	"note" text,
	"entered_late" boolean DEFAULT false NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "skylift_session_start" CHECK ("skylift_session"."start_min" between 0 and 1439),
	CONSTRAINT "skylift_session_end" CHECK ("skylift_session"."end_min" is null or ("skylift_session"."end_min" > "skylift_session"."start_min" and "skylift_session"."end_min" <= "skylift_session"."start_min" + 1440))
);
--> statement-breakpoint
ALTER TABLE "skylift_session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "skylift_operator" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "skylift_session" ADD CONSTRAINT "skylift_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skylift_session" ADD CONSTRAINT "skylift_session_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "skylift_session_user_date" ON "skylift_session" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "skylift_session_one_running" ON "skylift_session" USING btree ("user_id") WHERE "skylift_session"."end_min" is null;