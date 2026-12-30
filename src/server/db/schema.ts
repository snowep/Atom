import { sql } from "drizzle-orm";
import { check, index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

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
    check("character_inventory_slot_valid", sql.raw("\"equipped_slot\" IS NULL OR \"equipped_slot\" IN ('main-hand', 'body', 'off-hand')")),
    uniqueIndex("character_inventory_character_item_uq").on(table.characterId, table.itemId),
    uniqueIndex("character_inventory_character_slot_uq").on(table.characterId, table.equippedSlot),
    index("character_inventory_character_updated_at_idx").on(table.characterId, table.updatedAt),
  ],
);

export const characterQuests = sqliteTable(
  "character_quests",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    questId: text("quest_id").notNull(),
    status: text("status").notNull(),
    progress: integer("progress").notNull().default(0),
    definitionVersion: integer("definition_version").notNull().default(1),
    acceptedClockHour: integer("accepted_clock_hour").notNull().default(0),
    objectiveState: text("objective_state").notNull().default("{}"),
    failureReason: text("failure_reason"),
    rewardClaimed: integer("reward_claimed", { mode: "boolean" }).notNull().default(false),
    acceptedAt: integer("accepted_at", { mode: "timestamp_ms" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("character_quests_status_valid", sql.raw("\"status\" IN ('active', 'completed', 'failed')")),
    check("character_quests_progress_non_negative", sql.raw('"progress" >= 0')),
    uniqueIndex("character_quests_character_quest_uq").on(table.characterId, table.questId),
    index("character_quests_character_status_idx").on(table.characterId, table.status),
  ],
);

export const worlds = sqliteTable(
  "worlds",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    seed: text("seed").notNull(),
    clockHour: integer("clock_hour").notNull(),
    lastSimulatedAt: integer("last_simulated_at", { mode: "timestamp_ms" }).notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  () => [check("worlds_clock_hour_non_negative", sql.raw('"clock_hour" >= 0'))],
);

export const worldLocations = sqliteTable(
  "world_locations",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull(),
    region: text("region").notNull(),
    description: text("description").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("world_locations_world_idx").on(table.worldId)],
);

export const characterWorldStates = sqliteTable(
  "character_world_states",
  {
    characterId: text("character_id").primaryKey().references(() => characters.id, { onDelete: "cascade" }),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    locationId: text("location_id").notNull().references(() => worldLocations.id, { onDelete: "restrict" }),
    currency: integer("currency").notNull().default(50),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("character_world_states_currency_non_negative", sql.raw('"currency" >= 0')),
    index("character_world_states_world_location_idx").on(table.worldId, table.locationId),
  ],
);

export const worldFactions = sqliteTable(
  "world_factions",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type").notNull(),
    headquartersLocationId: text("headquarters_location_id").notNull()
      .references(() => worldLocations.id, { onDelete: "restrict" }),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("world_factions_world_idx").on(table.worldId)],
);

export const worldNpcs = sqliteTable(
  "world_npcs",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    profession: text("profession").notNull(),
    locationId: text("location_id").notNull()
      .references(() => worldLocations.id, { onDelete: "restrict" }),
    activity: text("activity").notNull(),
    nextActionAt: integer("next_action_at").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("world_npcs_world_location_idx").on(table.worldId, table.locationId)],
);

export const characterNpcRelationships = sqliteTable(
  "character_npc_relationships",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    npcId: text("npc_id").notNull().references(() => worldNpcs.id, { onDelete: "cascade" }),
    affinity: integer("affinity").notNull().default(0),
    trust: integer("trust").notNull().default(0),
    gainDay: integer("gain_day").notNull().default(0),
    affinityGainToday: integer("affinity_gain_today").notNull().default(0),
    trustGainToday: integer("trust_gain_today").notNull().default(0),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("character_npc_relationships_affinity_bounds", sql.raw('"affinity" >= -100 AND "affinity" <= 100')),
    check("character_npc_relationships_trust_bounds", sql.raw('"trust" >= -100 AND "trust" <= 100')),
    uniqueIndex("character_npc_relationships_pair_uq").on(table.characterId, table.npcId),
    index("character_npc_relationships_npc_idx").on(table.npcId),
  ],
);

export const conversationTurns = sqliteTable(
  "conversation_turns",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    npcId: text("npc_id").notNull().references(() => worldNpcs.id, { onDelete: "cascade" }),
    playerInput: text("player_input").notNull(),
    npcResponse: text("npc_response").notNull(),
    nodeId: text("node_id").notNull(),
    intent: text("intent").notNull(),
    confidence: real("confidence").notNull(),
    resolvedTopic: text("resolved_topic"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("conversation_turns_confidence_bounds", sql.raw('"confidence" >= 0 AND "confidence" <= 1')),
    index("conversation_turns_character_npc_created_idx").on(table.characterId, table.npcId, table.createdAt),
    index("conversation_turns_npc_created_idx").on(table.npcId, table.createdAt),
  ],
);

export const worldRelationships = sqliteTable(
  "world_relationships",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    fromNpcId: text("from_npc_id").notNull().references(() => worldNpcs.id, { onDelete: "cascade" }),
    toNpcId: text("to_npc_id").notNull().references(() => worldNpcs.id, { onDelete: "cascade" }),
    affinity: integer("affinity").notNull(),
    trust: integer("trust").notNull(),
    payload: text("payload").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("world_relationships_distinct_npcs", sql.raw('"from_npc_id" != "to_npc_id"')),
    check("world_relationships_affinity_bounds", sql.raw('"affinity" >= -100 AND "affinity" <= 100')),
    check("world_relationships_trust_bounds", sql.raw('"trust" >= -100 AND "trust" <= 100')),
    uniqueIndex("world_relationships_pair_uq").on(table.fromNpcId, table.toNpcId),
  ],
);

export const worldEvents = sqliteTable(
  "world_events",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    locationId: text("location_id").references(() => worldLocations.id, { onDelete: "set null" }),
    eventType: text("event_type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    clockHour: integer("clock_hour").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("world_events_world_clock_idx").on(table.worldId, table.clockHour)],
);

export const worldEventsArchive = sqliteTable(
  "world_events_archive",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull(),
    locationId: text("location_id"),
    eventType: text("event_type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    clockHour: integer("clock_hour").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("world_events_archive_world_clock_idx").on(table.worldId, table.clockHour)],
);

export const worldMemories = sqliteTable(
  "world_memories",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    npcId: text("npc_id").notNull().references(() => worldNpcs.id, { onDelete: "cascade" }),
    eventId: text("event_id").notNull().references(() => worldEvents.id, { onDelete: "cascade" }),
    knowledgeKind: text("knowledge_kind").notNull(),
    sourceNpcId: text("source_npc_id").references(() => worldNpcs.id, { onDelete: "set null" }),
    clockHour: integer("clock_hour").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("world_memories_npc_event_uq").on(table.npcId, table.eventId),
    index("world_memories_npc_clock_idx").on(table.npcId, table.clockHour),
  ],
);

export const worldResources = sqliteTable(
  "world_resources",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    locationId: text("location_id").notNull()
      .references(() => worldLocations.id, { onDelete: "cascade" }),
    resourceId: text("resource_id").notNull(),
    quantity: integer("quantity").notNull(),
    capacity: integer("capacity").notNull(),
    regenerationPerCycle: integer("regeneration_per_cycle").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("world_resources_quantity_bounds", sql.raw('"quantity" >= 0 AND "quantity" <= "capacity"')),
    uniqueIndex("world_resources_location_resource_uq").on(table.locationId, table.resourceId),
  ],
);

export const worldMarkets = sqliteTable(
  "world_markets",
  {
    id: text("id").primaryKey(),
    worldId: text("world_id").notNull().references(() => worlds.id, { onDelete: "cascade" }),
    locationId: text("location_id").notNull()
      .references(() => worldLocations.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    stock: integer("stock").notNull(),
    basePrice: integer("base_price").notNull(),
    currentPrice: integer("current_price").notNull(),
    supply: integer("supply").notNull(),
    demand: integer("demand").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("world_markets_positive_values", sql.raw('"stock" >= 0 AND "base_price" > 0 AND "current_price" > 0 AND "supply" > 0 AND "demand" > 0')),
    uniqueIndex("world_markets_location_item_uq").on(table.locationId, table.itemId),
    index("world_markets_world_idx").on(table.worldId),
  ],
);


export const characterEncounters = sqliteTable(
  "character_encounters",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    activeCharacterId: text("active_character_id"),
    locationId: text("location_id").notNull(),
    status: text("status").notNull(),
    round: integer("round").notNull(),
    activeActor: text("active_actor").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("character_encounters_status_valid", sql.raw("\"status\" IN ('active', 'victory', 'defeat', 'retreated')")),
    check("character_encounters_round_positive", sql.raw('"round" >= 1')),
    check("character_encounters_actor_valid", sql.raw("\"active_actor\" IN ('player', 'enemy', 'none')")),
    uniqueIndex("character_encounters_active_character_uq").on(table.activeCharacterId),
    index("character_encounters_character_created_at_idx").on(table.characterId, table.createdAt),
  ],
);

export const characterEncounterEvents = sqliteTable(
  "character_encounter_events",
  {
    id: text("id").primaryKey(),
    encounterId: text("encounter_id").notNull().references(() => characterEncounters.id, { onDelete: "cascade" }),
    actionId: text("action_id").notNull(),
    eventType: text("event_type").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("character_encounter_events_action_uq").on(table.encounterId, table.actionId),
    index("character_encounter_events_encounter_created_at_idx").on(table.encounterId, table.createdAt),
  ],
);


export const characterEconomyEvents = sqliteTable(
  "character_economy_events",
  {
    id: text("id").primaryKey(),
    characterId: text("character_id").notNull().references(() => characters.id, { onDelete: "cascade" }),
    actionId: text("action_id").notNull(),
    eventType: text("event_type").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("character_economy_events_action_uq").on(table.actionId),
    index("character_economy_events_character_created_at_idx").on(table.characterId, table.createdAt),
  ],
);
