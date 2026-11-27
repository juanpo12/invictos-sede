ALTER TABLE "notification_preferences" ADD COLUMN "meeting_reminder" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "sites" ADD COLUMN "meeting_days" integer[] DEFAULT '{}'::integer[] NOT NULL;--> statement-breakpoint
ALTER TABLE "sites" ADD COLUMN "meeting_time" text;