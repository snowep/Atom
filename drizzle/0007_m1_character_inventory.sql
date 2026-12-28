CREATE TABLE "character_inventory" (
  "id" text PRIMARY KEY NOT NULL,
  "character_id" text NOT NULL,
  "item_id" text NOT NULL,
  "quantity" integer NOT NULL,
  "equipped_slot" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "character_inventory_quantity_positive" CHECK ("quantity" >= 1 AND "quantity" <= 9999),
  CONSTRAINT "character_inventory_slot_valid" CHECK ("equipped_slot" IS NULL OR "equipped_slot" IN ('main-hand', 'body', 'off-hand')),
  FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "character_inventory_character_item_uq" ON "character_inventory" ("character_id", "item_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "character_inventory_character_slot_uq" ON "character_inventory" ("character_id", "equipped_slot");
--> statement-breakpoint
CREATE INDEX "character_inventory_character_updated_at_idx" ON "character_inventory" ("character_id", "updated_at");
