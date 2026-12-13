ALTER TABLE "customers" ADD COLUMN "password_hash" text;--> statement-breakpoint
CREATE UNIQUE INDEX "customers_email_uq" ON "customers" USING btree (lower("email"));