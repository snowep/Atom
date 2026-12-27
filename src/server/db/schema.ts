import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
