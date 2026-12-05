-- Per-side phone sharing (decision #30): each person shares only their own number.
ALTER TABLE "connections" ADD COLUMN "helper_phone_shared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "connections" ADD COLUMN "senior_phone_shared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Old one-flag rows meant both numbers were visible: keep that.
UPDATE "connections" SET "helper_phone_shared" = true, "senior_phone_shared" = true WHERE "phone_shared" = true;
