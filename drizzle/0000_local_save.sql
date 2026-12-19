CREATE TABLE `characters` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `character_saves` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `version` integer NOT NULL,
  `payload` text NOT NULL,
  `checksum` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `character_saves_character_created_idx` ON `character_saves` (`character_id`, `created_at`);
--> statement-breakpoint
CREATE TABLE `chronicle_entries` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `day` integer NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `chronicle_character_day_idx` ON `chronicle_entries` (`character_id`, `day`);
