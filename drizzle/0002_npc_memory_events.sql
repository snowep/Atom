CREATE TABLE IF NOT EXISTS `npc_memory_events` (
  `id` text PRIMARY KEY NOT NULL,
  `npc_id` text NOT NULL,
  `kind` text NOT NULL,
  `scope` text NOT NULL,
  `day` integer NOT NULL,
  `place` text NOT NULL,
  `summary` text NOT NULL,
  `player_text` text,
  `npc_text` text,
  `trust_delta` integer DEFAULT 0 NOT NULL,
  `affinity_delta` integer DEFAULT 0 NOT NULL,
  `promise_status` text,
  `source_event_id` text NOT NULL,
  `created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `npc_memory_source_kind_unique` ON `npc_memory_events` (`npc_id`,`source_event_id`,`kind`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `npc_memory_npc_day_idx` ON `npc_memory_events` (`npc_id`,`day`,`created_at`);
