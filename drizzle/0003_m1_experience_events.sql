CREATE TABLE `experience_events` (
  `event_id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `amount` integer NOT NULL,
  `source` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `experience_events_character_created_at_idx` ON `experience_events` (`character_id`, `created_at`);
