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

export const npcMemoryEvents = sqliteTable(
  "npc_memory_events",
  {
    id: text("id").primaryKey(),
    npcId: text("npc_id").notNull(),
    kind: text("kind").notNull(),
    scope: text("scope").notNull(),
    day: integer("day").notNull(),
    place: text("place").notNull(),
    summary: text("summary").notNull(),
    playerText: text("player_text"),
    npcText: text("npc_text"),
    trustDelta: integer("trust_delta").notNull().default(0),
    affinityDelta: integer("affinity_delta").notNull().default(0),
    promiseStatus: text("promise_status"),
    sourceEventId: text("source_event_id").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("npc_memory_source_kind_unique").on(table.npcId, table.sourceEventId, table.kind),
    index("npc_memory_npc_day_idx").on(table.npcId, table.day, table.createdAt),
  ],
);

export const schema = { characters, characterSaves, chronicleEntries, worldEventLog, npcMemoryEvents };
