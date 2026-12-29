CREATE TABLE IF NOT EXISTS "world_events_archive" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "location_id" text,
  "event_type" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL,
  "clock_hour" integer NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  "archived_at" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "world_events_archive_world_clock_idx"
  ON "world_events_archive" ("world_id", "clock_hour");
