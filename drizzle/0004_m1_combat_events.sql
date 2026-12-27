CREATE TABLE `combat_events` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `weapon_id` text NOT NULL,
  `target_defense` integer NOT NULL,
  `attack_roll_id` text NOT NULL,
  `damage_roll_id` text,
  `hit` integer NOT NULL,
  `damage_total` integer,
  `payload` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`attack_roll_id`) REFERENCES `dice_rolls`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`damage_roll_id`) REFERENCES `dice_rolls`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `combat_events_character_created_at_idx` ON `combat_events` (`character_id`, `created_at`);
--> statement-breakpoint
CREATE INDEX `combat_events_attack_roll_id_idx` ON `combat_events` (`attack_roll_id`);
