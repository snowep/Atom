CREATE TABLE "character_economy_events" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "action_id" text NOT NULL,
  "event_type" text NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_economy_events_action_uq" ON "character_economy_events" ("action_id");
--> statement-breakpoint
CREATE INDEX "character_economy_events_character_created_at_idx" ON "character_economy_events" ("character_id", "created_at");
