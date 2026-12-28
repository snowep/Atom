CREATE TABLE `characters` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `martial_path` text NOT NULL,
  `payload` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `characters_created_at_idx` ON `characters` (`created_at`);
--> statement-breakpoint
CREATE TABLE `dice_rolls` (
  `id` text PRIMARY KEY NOT NULL,
  `expression` text NOT NULL,
  `total` integer NOT NULL,
  `rules_version` text NOT NULL,
  `context` text,
  `payload` text NOT NULL,
  `created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `dice_rolls_created_at_idx` ON `dice_rolls` (`created_at`);
