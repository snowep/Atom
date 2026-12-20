CREATE TABLE `world_event_log` (
  `id` text PRIMARY KEY NOT NULL,
  `sequence` integer NOT NULL,
  `scope` text NOT NULL,
  `scope_id` text,
  `actor_id` text NOT NULL,
  `event_type` text NOT NULL,
  `tick` integer NOT NULL,
  `payload` text NOT NULL,
  `created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `world_event_log_sequence_unique` ON `world_event_log` (`sequence`);
--> statement-breakpoint
CREATE INDEX `world_event_log_scope_sequence_idx` ON `world_event_log` (`scope`, `scope_id`, `sequence`);
