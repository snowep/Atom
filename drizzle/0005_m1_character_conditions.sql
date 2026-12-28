CREATE TABLE "character_conditions" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "condition" text NOT NULL,
  "source_actor_id" text,
  "remaining_turns" integer,
  "applied_at" integer NOT NULL,
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_conditions_character_condition_uq" ON "character_conditions" ("character_id", "condition");
--> statement-breakpoint
CREATE INDEX "character_conditions_character_applied_at_idx" ON "character_conditions" ("character_id", "applied_at");
