ALTER TABLE "character_quests" ADD COLUMN "definition_version" integer NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "character_quests" ADD COLUMN "accepted_clock_hour" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "character_quests" ADD COLUMN "objective_state" text NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "character_quests" ADD COLUMN "failure_reason" text;
--> statement-breakpoint
UPDATE "character_quests"
SET "accepted_clock_hour" = COALESCE((SELECT "clock_hour" FROM "worlds" WHERE "id" = 'murim-world-01'), 0)
WHERE "status" = 'active';
