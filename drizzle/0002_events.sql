ALTER TABLE "meetings" ADD COLUMN "kind" text DEFAULT 'meeting' NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "name" text;