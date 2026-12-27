import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const appMetadata = sqliteTable("app_metadata", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const characters = sqliteTable(
  "characters",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    martialPath: text("martial_path").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("characters_created_at_idx").on(table.createdAt)],
);

export const diceRolls = sqliteTable(
  "dice_rolls",
  {
    id: text("id").primaryKey(),
    expression: text("expression").notNull(),
    total: integer("total").notNull(),
    rulesVersion: text("rules_version").notNull(),
    context: text("context"),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("dice_rolls_created_at_idx").on(table.createdAt)],
);

export const ruleChecks = sqliteTable(
  "rule_checks",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    rollId: text("roll_id").notNull().references(() => diceRolls.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    targetNumber: integer("target_number").notNull(),
    total: integer("total").notNull(),
    success: integer("success", { mode: "boolean" }).notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("rule_checks_character_created_at_idx").on(table.characterId, table.createdAt),
    index("rule_checks_roll_id_idx").on(table.rollId),
  ],
);

  
export const experienceEvents = sqliteTable(
  "experience_events",
  {
    eventId: text("event_id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    source: text("source").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("experience_events_character_created_at_idx").on(table.characterId, table.createdAt),
  ],
);

export const combatEvents = sqliteTable(
  "combat_events",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    weaponId: text("weapon_id").notNull(),
    targetDefense: integer("target_defense").notNull(),
    attackRollId: text("attack_roll_id").notNull().references(() => diceRolls.id, { onDelete: "cascade" }),
    damageRollId: text("damage_roll_id").references(() => diceRolls.id, { onDelete: "set null" }),
    hit: integer("hit", { mode: "boolean" }).notNull(),
    damageTotal: integer("damage_total"),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("combat_events_character_created_at_idx").on(table.characterId, table.createdAt),
    index("combat_events_attack_roll_id_idx").on(table.attackRollId),
  ],
);

export const characterConditions = sqliteTable(
  "character_conditions",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    condition: text("condition").notNull(),
    sourceActorId: text("source_actor_id"),
    remainingTurns: integer("remaining_turns"),
    appliedAt: integer("applied_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("character_conditions_character_condition_uq").on(table.characterId, table.condition),
    index("character_conditions_character_applied_at_idx").on(table.characterId, table.appliedAt),
  ],
);
export const characterHealth = sqliteTable(
  "character_health",
  {
    characterId: text("character_id").primaryKey().references(() => characters.id, { onDelete: "cascade" }),
    hitDie: integer("hit_die").notNull(),
    maxHitPoints: integer("max_hit_points").notNull(),
    currentHitPoints: integer("current_hit_points").notNull(),
    hitDiceRemaining: integer("hit_dice_remaining").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
);

export const characterHealthEvents = sqliteTable(
  "character_health_events",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    amount: integer("amount").notNull(),
    appliedHpChange: integer("applied_hp_change").notNull(),
    previousHitPoints: integer("previous_hit_points").notNull(),
    currentHitPoints: integer("current_hit_points").notNull(),
    hitDiceDelta: integer("hit_dice_delta").notNull(),
    remainingHitDice: integer("remaining_hit_dice").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("character_health_events_character_created_at_idx").on(table.characterId, table.createdAt),
  ],
);

  
export const characterInventory = sqliteTable(
  "character_inventory",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    quantity: integer("quantity").notNull(),
    equippedSlot: text("equipped_slot"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("character_inventory_quantity_positive", sql.raw('"quantity" >= 1 AND "quantity" <= 9999')),
    check("character_inventory_slot_valid", sql.raw('"equipped_slot" IS NULL OR "equipped_slot" IN (''main-hand'', ''body'', ''off-hand'')')),
    uniqueIndex("character_inventory_character_item_uq").on(table.characterId, table.itemId),
    uniqueIndex("character_inventory_character_slot_uq").on(table.characterId, table.equippedSlot),
    index("character_inventory_character_updated_at_idx").on(table.characterId, table.updatedAt),
  ],
);
