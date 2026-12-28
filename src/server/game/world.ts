import { randomUUID } from "node:crypto";
import { FACTION_SEEDS, LOCATION_SEEDS, NPC_SEEDS } from "./world/seed";
import { recordWorldEventTx, type WorldEventInput } from "./world/events";
import { runNpcAction } from "./world/npc-behavior";
import { and, desc, eq } from "drizzle-orm";
import {
  MAX_MANUAL_ADVANCE_HOURS,
  MAX_OFFLINE_SIMULATION_HOURS,
  WORLD_ID,
  WORLD_SIMULATION_VERSION,
  WorldFactionStateSchema,
  WorldLocationStateSchema,
  WorldNpcStateSchema,
  WorldRecordStateSchema,
  type WorldSnapshot,
} from "@/game/world/types";
import {
  calculateMarketPrice,
  clampNeed,
  deterministicInt,
  getOfflineAdvanceHours,
  getWorldClockLabel,
  selectScheduledAction,
} from "@/game/world/simulation";
import { getDatabase } from "@/server/db";
import {
  worldEvents,
  worldFactions,
  worldLocations,
  worldMarkets,
  worldMemories,
  worldNpcs,
  worldRelationships,
  worldResources,
  worlds,
} from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];
type WorldRow = typeof worlds.$inferSelect;
type NpcRow = typeof worldNpcs.$inferSelect;
type MarketRow = typeof worldMarkets.$inferSelect;

const HOUR_MS = 60 * 60 * 1000;
const WORLD_SEED = "atom-kaifeng-world-seed-v1";

import { FACTION_SEEDS, LOCATION_SEEDS, NPC_SEEDS } from "./world/seed";









function parseJson<T>(value: string, parser: { parse: (input: unknown) => T }): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    throw new Error("Stored world data is not valid JSON.");
  }
  return parser.parse(parsed);
}

function loadWorldRow(tx: GameTransaction, worldId: string): WorldRow {
  const row = tx.select().from(worlds).where(eq(worlds.id, worldId)).get();
  if (!row) throw new Error("The requested world does not exist.");
  parseJson(row.payload, WorldRecordStateSchema);
  return row;
}

export function ensureWorld(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): void {
  const existing = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (existing) {
    parseJson(existing.payload, WorldRecordStateSchema);
    return;
  }

  const recordState = WorldRecordStateSchema.parse({
    schemaVersion: 1,
    simulationVersion: WORLD_SIMULATION_VERSION,
    offlineProgressionCapHours: MAX_OFFLINE_SIMULATION_HOURS,
  });
  db.transaction((tx) => {
    const current = tx.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
    if (current) return;
    tx.insert(worlds).values({
      id: WORLD_ID,
      name: "The Central Plains",
      seed: WORLD_SEED,
      clockHour: 6,
      lastSimulatedAt: now,
      payload: JSON.stringify(recordState),
      createdAt: now,
      updatedAt: now,
    }).run();

    for (const location of LOCATION_SEEDS) {
      tx.insert(worldLocations).values({
        id: location.id,
        worldId: WORLD_ID,
        name: location.name,
        category: location.category,
        region: location.region,
        description: location.description,
        payload: JSON.stringify(location.state),
        createdAt: now,
        updatedAt: now,
      }).run();
    }

    for (const faction of FACTION_SEEDS) {
      tx.insert(worldFactions).values({
        id: faction.id,
        worldId: WORLD_ID,
        name: faction.name,
        type: faction.type,
        headquartersLocationId: faction.headquartersLocationId,
        payload: JSON.stringify(faction.state),
        createdAt: now,
        updatedAt: now,
      }).run();
    }

    for (const npc of NPC_SEEDS) {
      tx.insert(worldNpcs).values({
        id: npc.id,
        worldId: WORLD_ID,
        name: npc.name,
        profession: npc.profession,
        locationId: npc.locationId,
        activity: npc.activity,
        nextActionAt: 7,
        payload: JSON.stringify(npc.state),
        createdAt: now,
        updatedAt: now,
      }).run();
    }

    const resources = [
      { id: "resource-grove-wild-herb", locationId: "loc-bamboo-grove", resourceId: "wild-herb", quantity: 18, capacity: 30, regeneration: 1 },
      { id: "resource-grove-spirit-bamboo", locationId: "loc-bamboo-grove", resourceId: "spirit-bamboo", quantity: 9, capacity: 16, regeneration: 1 },
      { id: "resource-river-iron-sand", locationId: "loc-jade-river", resourceId: "iron-sand", quantity: 12, capacity: 24, regeneration: 1 },
      { id: "resource-peak-mountain-ginseng", locationId: "loc-azure-peak", resourceId: "mountain-ginseng", quantity: 6, capacity: 10, regeneration: 1 },
    ];
    for (const resource of resources) {
      tx.insert(worldResources).values({
        id: resource.id,
        worldId: WORLD_ID,
        locationId: resource.locationId,
        resourceId: resource.resourceId,
        quantity: resource.quantity,
        capacity: resource.capacity,
        regenerationPerCycle: resource.regeneration,
        updatedAt: now,
      }).run();
    }

    const markets = [
      { id: "market-kaifeng-herbs", locationId: "loc-kaifeng", itemId: "dried-herb-bundle", stock: 14, basePrice: 8, supply: 14, demand: 18 },
      { id: "market-kaifeng-tea", locationId: "loc-kaifeng", itemId: "river-tea", stock: 28, basePrice: 3, supply: 28, demand: 22 },
      { id: "market-kaifeng-iron", locationId: "loc-kaifeng", itemId: "iron-ingot", stock: 9, basePrice: 16, supply: 9, demand: 13 },
      { id: "market-river-fish", locationId: "loc-jade-river", itemId: "river-fish", stock: 20, basePrice: 4, supply: 20, demand: 17 },
    ];
    for (const market of markets) {
      tx.insert(worldMarkets).values({
        ...market,
        worldId: WORLD_ID,
        currentPrice: calculateMarketPrice(market.basePrice, market.supply, market.demand),
        updatedAt: now,
      }).run();
    }
  });
}

/**
 * Record a world event and give knowledge only to actors and NPCs physically
 * present at its location. This is also the extension point for later M3
 * player-created events; the engine never broadcasts events to every NPC.
 */
export function recordObservedWorldEvent(
  input: WorldEventInput,
  db: GameDatabase = getDatabase(),
): string {
  ensureWorld(db);
  return db.transaction((tx) => recordWorldEventTx(tx, input));
}

function updateEnvironmentAndFactions(
  tx: GameTransaction,
  worldId: string,
  seed: string,
  clockHour: number,
  now: Date,
): void {
  const weatherOptions = ["Clear", "Misty", "Breezy", "Light rain", "Clouded"];
  for (const location of tx.select().from(worldLocations).where(eq(worldLocations.worldId, worldId)).all()) {
    const state = parseJson(location.payload, WorldLocationStateSchema);
    state.environment.weather = weatherOptions[deterministicInt(
      seed,
      clockHour + ":" + location.id + ":weather",
      0,
      weatherOptions.length - 1,
    )] ?? "Clear";
    state.environment.temperatureC = Math.max(2, Math.min(34,
      state.environment.temperatureC + deterministicInt(seed, clockHour + ":" + location.id + ":temperature", -2, 2),
    ));
    tx.update(worldLocations).set({
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldLocations.id, location.id)).run();
  }

  for (const faction of tx.select().from(worldFactions).where(eq(worldFactions.worldId, worldId)).all()) {
    const state = parseJson(faction.payload, WorldFactionStateSchema);
    const members = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, worldId)).all()
      .filter((npc) => parseJson(npc.payload, WorldNpcStateSchema).factionId === faction.id).length;
    state.influence = Math.min(1000, state.influence + (members > 0 ? 1 : 0));
    state.treasury = Math.min(1_000_000, state.treasury + members);
    tx.update(worldFactions).set({
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldFactions.id, faction.id)).run();
  }
}

function runWorldTick(
  tx: GameTransaction,
  world: WorldRow,
  clockHour: number,
  now: Date,
): void {
  const npcRows = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, world.id))
    .orderBy(worldNpcs.id).all();
  for (const npc of npcRows) {
    runNpcAction(tx, world.id, world.seed, clockHour, npc, now);
  }

  if (clockHour % 6 === 0) {
    for (const resource of tx.select().from(worldResources)
      .where(eq(worldResources.worldId, world.id)).all()) {
      const updated = Math.min(resource.capacity, resource.quantity + resource.regenerationPerCycle);
      tx.update(worldResources).set({ quantity: updated, updatedAt: now })
        .where(eq(worldResources.id, resource.id)).run();
    }

    for (const market of tx.select().from(worldMarkets)
      .where(eq(worldMarkets.worldId, world.id)).all()) {
      const supply = Math.max(1, Math.min(1000, market.supply + deterministicInt(
        world.seed, clockHour + ":" + market.id + ":supply", -1, 1,
      )));
      const demand = Math.max(1, Math.min(1000, market.demand + deterministicInt(
        world.seed, clockHour + ":" + market.id + ":demand", -1, 1,
      )));
      tx.update(worldMarkets).set({
        supply,
        demand,
        currentPrice: calculateMarketPrice(market.basePrice, supply, demand),
        updatedAt: now,
      }).where(eq(worldMarkets.id, market.id)).run();
    }
    spreadLocalRumors(tx, world.id, clockHour, now);
  }

  if (clockHour % 24 === 0) {
    updateEnvironmentAndFactions(tx, world.id, world.seed, clockHour, now);
  }
}

function simulateHours(
  db: GameDatabase,
  worldId: string,
  hours: number,
  lastSimulatedAt: Date,
): void {
  db.transaction((tx) => {
    const world = loadWorldRow(tx, worldId);
    for (let offset = 1; offset <= hours; offset += 1) {
      runWorldTick(tx, world, world.clockHour + offset, lastSimulatedAt);
    }
    tx.update(worlds).set({
      clockHour: world.clockHour + hours,
      lastSimulatedAt,
      updatedAt: lastSimulatedAt,
    }).where(eq(worlds.id, worldId)).run();
  });
}

export function catchUpWorld(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): { hours: number; skippedHours: number } {
  ensureWorld(db, now);
  const current = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!current) throw new Error("The seeded world could not be loaded.");
  const result = getOfflineAdvanceHours(current.lastSimulatedAt, now);
  if (result.hours === 0) return result;

  const nextLastSimulatedAt = result.skippedHours > 0
    ? now
    : new Date(current.lastSimulatedAt.getTime() + result.hours * HOUR_MS);
  simulateHours(db, current.id, result.hours, nextLastSimulatedAt);
  return result;
}

export function advanceWorldHours(
  hours: number,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): void {
  if (!Number.isSafeInteger(hours) || hours < 1 || hours > MAX_MANUAL_ADVANCE_HOURS) {
    throw new RangeError("Manual world advancement must be between 1 and " + MAX_MANUAL_ADVANCE_HOURS + " hours.");
  }
  ensureWorld(db, now);
  const current = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!current) throw new Error("The world could not be loaded.");
  simulateHours(db, current.id, hours, now);
}

export function getWorldSnapshot(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): WorldSnapshot {
  ensureWorld(db, now);
  catchUpWorld(db, now);

  const world = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!world) throw new Error("The world could not be loaded.");
  const worldState = parseJson(world.payload, WorldRecordStateSchema);

  const locationRows = db.select().from(worldLocations)
    .where(eq(worldLocations.worldId, world.id)).orderBy(worldLocations.name).all();
  const locationStateById = new Map(locationRows.map((location) => [
    location.id,
    parseJson(location.payload, WorldLocationStateSchema),
  ]));
  const locationNameById = new Map(locationRows.map((location) => [location.id, location.name]));
  const resourcesByLocation = new Map<string, Array<{ resourceId: string; quantity: number; capacity: number }>>();
  for (const resource of db.select().from(worldResources).where(eq(worldResources.worldId, world.id)).all()) {
    const list = resourcesByLocation.get(resource.locationId) ?? [];
    list.push({ resourceId: resource.resourceId, quantity: resource.quantity, capacity: resource.capacity });
    resourcesByLocation.set(resource.locationId, list);
  }

  const memoryCounts = new Map<string, number>();
  for (const memory of db.select().from(worldMemories).where(eq(worldMemories.worldId, world.id)).all()) {
    memoryCounts.set(memory.npcId, (memoryCounts.get(memory.npcId) ?? 0) + 1);
  }

  const npcs = db.select().from(worldNpcs).where(eq(worldNpcs.worldId, world.id))
    .orderBy(worldNpcs.name).all().map((npc) => ({
      id: npc.id,
      name: npc.name,
      profession: npc.profession,
      activity: npc.activity,
      locationId: npc.locationId,
      locationName: locationNameById.get(npc.locationId) ?? "Unknown location",
      state: parseJson(npc.payload, WorldNpcStateSchema),
      memoryCount: memoryCounts.get(npc.id) ?? 0,
    }));

  const factions = db.select().from(worldFactions).where(eq(worldFactions.worldId, world.id))
    .orderBy(worldFactions.name).all().map((faction) => ({
      id: faction.id,
      name: faction.name,
      type: faction.type,
      headquartersLocationId: faction.headquartersLocationId,
      state: parseJson(faction.payload, WorldFactionStateSchema),
    }));

  const events = db.select().from(worldEvents).where(eq(worldEvents.worldId, world.id))
    .orderBy(desc(worldEvents.clockHour)).limit(20).all().map((event) => ({
      id: event.id,
      locationId: event.locationId,
      eventType: event.eventType,
      title: event.title,
      description: event.description,
      clockHour: event.clockHour,
      createdAt: event.createdAt.toISOString(),
    }));

  const relationships = db.select().from(worldRelationships)
    .where(eq(worldRelationships.worldId, world.id)).all().map((relationship) => ({
      fromNpcId: relationship.fromNpcId,
      toNpcId: relationship.toNpcId,
      affinity: relationship.affinity,
      trust: relationship.trust,
    }));

  const markets = db.select().from(worldMarkets).where(eq(worldMarkets.worldId, world.id))
    .orderBy(worldMarkets.itemId).all().map((market) => ({
      locationId: market.locationId,
      itemId: market.itemId,
      stock: market.stock,
      basePrice: market.basePrice,
      currentPrice: market.currentPrice,
      supply: market.supply,
      demand: market.demand,
    }));

  return {
    world: {
      id: world.id,
      name: world.name,
      clockHour: world.clockHour,
      clockLabel: getWorldClockLabel(world.clockHour),
      lastSimulatedAt: world.lastSimulatedAt.toISOString(),
      offlineProgressionCapHours: worldState.offlineProgressionCapHours,
      simulationVersion: worldState.simulationVersion,
    },
    locations: locationRows.map((location) => ({
      id: location.id,
      name: location.name,
      category: location.category,
      region: location.region,
      description: location.description,
      state: locationStateById.get(location.id) as WorldLocationState,
      resources: resourcesByLocation.get(location.id) ?? [],
    })),
    npcs,
    factions,
    relationships,
    events,
    markets,
  };
}
