CREATE TABLE "character_encounters" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "active_character_id" text,
  "location_id" text NOT NULL,
  "status" text NOT NULL,
  "round" integer NOT NULL,
  "active_actor" text NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "character_encounters_status_valid" CHECK ("status" IN ('active', 'victory', 'defeat', 'retreated')),
  CONSTRAINT "character_encounters_round_positive" CHECK ("round" >= 1),
  CONSTRAINT "character_encounters_actor_valid" CHECK ("active_actor" IN ('player', 'enemy', 'none')),
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_encounters_active_character_uq" ON "character_encounters" ("active_character_id");
--> statement-breakpoint
CREATE INDEX "character_encounters_character_created_at_idx" ON "character_encounters" ("character_id", "created_at");
--> statement-breakpoint
CREATE TABLE "character_encounter_events" (
  "id" text PRIMARY KEY NOT NULL,
  "encounter_id" text NOT NULL,
  "action_id" text NOT NULL,
  "event_type" text NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  FOREIGN KEY ("encounter_id") REFERENCES "character_encounters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_encounter_events_action_uq" ON "character_encounter_events" ("encounter_id", "action_id");
--> statement-breakpoint
CREATE INDEX "character_encounter_events_encounter_created_at_idx" ON "character_encounter_events" ("encounter_id", "created_at");
