CREATE TABLE "character_health" (
  "character_id" text PRIMARY KEY NOT NULL,
  "hit_die" integer NOT NULL,
  "max_hit_points" integer NOT NULL,
  "current_hit_points" integer NOT NULL,
  "hit_dice_remaining" integer NOT NULL,
  "updated_at" integer NOT NULL,
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE "character_health_events" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "event_type" text NOT NULL,
  "amount" integer NOT NULL,
  "applied_hp_change" integer NOT NULL,
  "previous_hit_points" integer NOT NULL,
  "current_hit_points" integer NOT NULL,
  "hit_dice_delta" integer NOT NULL,
  "remaining_hit_dice" integer NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX "character_health_events_character_created_at_idx" ON "character_health_events" ("character_id", "created_at");
