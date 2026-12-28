CREATE TABLE "character_quests" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "quest_id" text NOT NULL,
  "status" text NOT NULL,
  "progress" integer DEFAULT 0 NOT NULL,
  "reward_claimed" integer DEFAULT 0 NOT NULL,
  "accepted_at" integer NOT NULL,
  "completed_at" integer,
  "updated_at" integer NOT NULL,
  CONSTRAINT "character_quests_status_valid" CHECK ("status" IN ('active', 'completed', 'failed')),
  CONSTRAINT "character_quests_progress_non_negative" CHECK ("progress" >= 0),
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_quests_character_quest_uq" ON "character_quests" ("character_id", "quest_id");
--> statement-breakpoint
CREATE INDEX "character_quests_character_status_idx" ON "character_quests" ("character_id", "status");
--> statement-breakpoint
CREATE TABLE "character_world_states" (
  "character_id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "location_id" text NOT NULL,
  "currency" integer DEFAULT 50 NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "character_world_states_currency_non_negative" CHECK ("currency" >= 0),
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX "character_world_states_world_location_idx" ON "character_world_states" ("world_id", "location_id");
--> statement-breakpoint
CREATE TABLE "character_npc_relationships" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "npc_id" text NOT NULL,
  "affinity" integer DEFAULT 0 NOT NULL,
  "trust" integer DEFAULT 0 NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "character_npc_relationships_affinity_bounds" CHECK ("affinity" >= -100 AND "affinity" <= 100),
  CONSTRAINT "character_npc_relationships_trust_bounds" CHECK ("trust" >= -100 AND "trust" <= 100),
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("npc_id") REFERENCES "world_npcs"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_npc_relationships_pair_uq" ON "character_npc_relationships" ("character_id", "npc_id");
--> statement-breakpoint
CREATE INDEX "character_npc_relationships_npc_idx" ON "character_npc_relationships" ("npc_id");
