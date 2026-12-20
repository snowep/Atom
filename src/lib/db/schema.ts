import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const characters = sqliteTable("characters", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const characterSaves = sqliteTable(
  "character_saves",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id")
      .notNull()
      .references(() => characters.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    payload: text("payload").notNull(),
    checksum: text("checksum").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("character_saves_character_created_idx").on(table.characterId, table.createdAt)],
);

export const chronicleEntries = sqliteTable(
  "chronicle_entries",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id")
      .notNull()
      .references(() => characters.id, { onDelete: "cascade" }),
    day: integer("day").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("chronicle_character_day_idx").on(table.characterId, table.day)],
);


export const worldEventLog = sqliteTable(
  "world_event_log",
  {
    id: text("id").primaryKey(),
    sequence: integer("sequence").notNull(),
    scope: text("scope").notNull(),
    scopeId: text("scope_id"),
    actorId: text("actor_id").notNull(),
    eventType: text("event_type").notNull(),
    tick: integer("tick").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("world_event_log_sequence_unique").on(table.sequence),
    index("world_event_log_scope_sequence_idx").on(table.scope, table.scopeId, table.sequence),
  ],
);

export const schema = { characters, characterSaves, chronicleEntries, worldEventLog };
