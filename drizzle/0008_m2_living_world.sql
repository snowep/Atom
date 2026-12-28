CREATE TABLE "worlds" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "seed" text NOT NULL,
  "clock_hour" integer NOT NULL,
  "last_simulated_at" integer NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "worlds_clock_hour_non_negative" CHECK ("clock_hour" >= 0)
);
--> statement-breakpoint
CREATE TABLE "world_locations" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "name" text NOT NULL,
  "category" text NOT NULL,
  "region" text NOT NULL,
  "description" text NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX "world_locations_world_idx" ON "world_locations" ("world_id");
--> statement-breakpoint
CREATE TABLE "world_factions" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "name" text NOT NULL,
  "type" text NOT NULL,
  "headquarters_location_id" text NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("headquarters_location_id") REFERENCES "world_locations"("id") ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX "world_factions_world_idx" ON "world_factions" ("world_id");
--> statement-breakpoint
CREATE TABLE "world_npcs" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "name" text NOT NULL,
  "profession" text NOT NULL,
  "location_id" text NOT NULL,
  "activity" text NOT NULL,
  "next_action_at" integer NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX "world_npcs_world_location_idx" ON "world_npcs" ("world_id", "location_id");
--> statement-breakpoint
CREATE TABLE "world_relationships" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "from_npc_id" text NOT NULL,
  "to_npc_id" text NOT NULL,
  "affinity" integer NOT NULL,
  "trust" integer NOT NULL,
  "payload" text NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "world_relationships_distinct_npcs" CHECK ("from_npc_id" != "to_npc_id"),
  CONSTRAINT "world_relationships_affinity_bounds" CHECK ("affinity" >= -100 AND "affinity" <= 100),
  CONSTRAINT "world_relationships_trust_bounds" CHECK ("trust" >= -100 AND "trust" <= 100),
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("from_npc_id") REFERENCES "world_npcs"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("to_npc_id") REFERENCES "world_npcs"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "world_relationships_pair_uq" ON "world_relationships" ("from_npc_id", "to_npc_id");
--> statement-breakpoint
CREATE TABLE "world_memories" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "npc_id" text NOT NULL,
  "event_id" text NOT NULL,
  "knowledge_kind" text NOT NULL,
  "source_npc_id" text,
  "clock_hour" integer NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("npc_id") REFERENCES "world_npcs"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("event_id") REFERENCES "world_events"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("source_npc_id") REFERENCES "world_npcs"("id") ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX "world_memories_npc_event_uq" ON "world_memories" ("npc_id", "event_id");
--> statement-breakpoint
CREATE INDEX "world_memories_npc_clock_idx" ON "world_memories" ("npc_id", "clock_hour");
--> statement-breakpoint
CREATE TABLE "world_events" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "location_id" text,
  "event_type" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL,
  "clock_hour" integer NOT NULL,
  "payload" text NOT NULL,
  "created_at" integer NOT NULL,
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX "world_events_world_clock_idx" ON "world_events" ("world_id", "clock_hour");
--> statement-breakpoint
CREATE TABLE "world_resources" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "location_id" text NOT NULL,
  "resource_id" text NOT NULL,
  "quantity" integer NOT NULL,
  "capacity" integer NOT NULL,
  "regeneration_per_cycle" integer NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "world_resources_quantity_bounds" CHECK ("quantity" >= 0 AND "quantity" <= "capacity"),
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "world_resources_location_resource_uq" ON "world_resources" ("location_id", "resource_id");
--> statement-breakpoint
CREATE TABLE "world_markets" (
  "id" text PRIMARY KEY NOT NULL,
  "world_id" text NOT NULL,
  "location_id" text NOT NULL,
  "item_id" text NOT NULL,
  "stock" integer NOT NULL,
  "base_price" integer NOT NULL,
  "current_price" integer NOT NULL,
  "supply" integer NOT NULL,
  "demand" integer NOT NULL,
  "updated_at" integer NOT NULL,
  CONSTRAINT "world_markets_positive_values" CHECK ("stock" >= 0 AND "base_price" > 0 AND "current_price" > 0 AND "supply" > 0 AND "demand" > 0),
  FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "world_markets_location_item_uq" ON "world_markets" ("location_id", "item_id");
--> statement-breakpoint
CREATE INDEX "world_markets_world_idx" ON "world_markets" ("world_id");
