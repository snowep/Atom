CREATE TABLE `rule_checks` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `roll_id` text NOT NULL,
  `kind` text NOT NULL,
  `target_number` integer NOT NULL,
  `total` integer NOT NULL,
  `success` integer NOT NULL,
  `payload` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`roll_id`) REFERENCES `dice_rolls`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `rule_checks_character_created_at_idx` ON `rule_checks` (`character_id`, `created_at`);
--> statement-breakpoint
CREATE INDEX `rule_checks_roll_id_idx` ON `rule_checks` (`roll_id`);
