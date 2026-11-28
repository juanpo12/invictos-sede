ALTER TABLE "meetings" ADD COLUMN IF NOT EXISTS "kind" text DEFAULT 'meeting' NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN IF NOT EXISTS "name" text;