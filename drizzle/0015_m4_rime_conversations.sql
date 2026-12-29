CREATE TABLE "conversation_turns" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL REFERENCES "characters"("id") ON DELETE CASCADE,
  "npc_id" text NOT NULL REFERENCES "world_npcs"("id") ON DELETE CASCADE,
  "player_input" text NOT NULL,
  "npc_response" text NOT NULL,
  "node_id" text NOT NULL,
  "intent" text NOT NULL,
  "confidence" real NOT NULL CHECK ("confidence" >= 0 AND "confidence" <= 1),
  "resolved_topic" text,
  "created_at" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX "conversation_turns_character_npc_created_idx"
  ON "conversation_turns" ("character_id", "npc_id", "created_at");
--> statement-breakpoint
CREATE INDEX "conversation_turns_npc_created_idx"
  ON "conversation_turns" ("npc_id", "created_at");
