ALTER TABLE "user" ADD COLUMN "machine_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "user_machine_id" ON "user" USING btree ("machine_id");