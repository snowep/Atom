ALTER TABLE "character_npc_relationships"
  ADD COLUMN "gain_day" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "character_npc_relationships"
  ADD COLUMN "affinity_gain_today" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "character_npc_relationships"
  ADD COLUMN "trust_gain_today" integer NOT NULL DEFAULT 0;
