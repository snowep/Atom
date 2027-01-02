import {
  archiveOldWorldEventsTx,
  recordWorldEventIfAbsentTx,
  recordWorldEventTx,
  type WorldEventInput,
} from "./world/events";
import { runNpcAction, spreadLocalRumors } from "./world/npc-behavior";
import { ensureWorld } from "./world/persistence";
export { ensureWorld } from "./world/persistence";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  MAX_MANUAL_ADVANCE_HOURS,
  WORLD_ID,
  WorldFactionStateSchema,
  WorldLocationStateSchema,
  WorldNpcStateSchema,
  WorldRecordStateSchema,
  type WorldSnapshot,
  type WorldLocationState,
} from "@/game/world/types";
import {
  calculateMarketPrice,
  moveMarketDemandTowardSupply,
  deterministicInt,
  getOfflineAdvanceHours,
  getWorldClockLabel,
} from "@/game/world/simulation";
import { getDatabase } from "@/server/db";
import { WORLD_SCHEDULER_LOCK_LEASE_MS } from "@/server/game/world/scheduler-lock";
import {
  appMetadata,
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

const HOUR_MS = 60 * 60 * 1000;
const WORLD_SCHEDULER_LOCK_KEY = "world_scheduler_lock";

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

export function recordObservedWorldEvent(
  input: WorldEventInput,
  db: GameDatabase = getDatabase(),
): string {
  ensureWorld(db);
  return db.transaction((tx) => recordWorldEventTx(tx, input));
}

function updateEnvironment(
  tx: GameTransaction,
  worldId: string,
  seed: string,
  clockHour: number,
  now: Date,
): void {
  const weatherOptions = ["Clear", "Misty", "Breezy", "Light rain", "Clouded"];
  for (const location of tx.select().from(worldLocations).where(eq(worldLocations.worldId, worldId)).all()) {
    const state = parseJson(location.payload, WorldLocationStateSchema);
    const previousWeather = state.environment.weather;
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
    if (previousWeather !== state.environment.weather) {
      recordWorldEventIfAbsentTx(tx, {
        worldId,
        locationId: location.id,
        eventType: "weather-shift",
        title: "Weather changes in " + location.name,
        description: "The weather shifted from " + previousWeather.toLowerCase()
          + " to " + state.environment.weather.toLowerCase() + ".",
        clockHour,
        now,
      }, 24);
    }
  }

  // Faction wealth and influence are changed by member work/training actions,
  // not minted automatically when a calendar day passes.
}

function runWorldTick(
  tx: GameTransaction,
  world: WorldRow,
  clockHour: number,
  now: Date,
  skipNpcIds?: ReadonlySet<string>,
): void {
  const npcRows = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, world.id))
    .orderBy(worldNpcs.id).all();
  for (const npc of npcRows) {
    if (!skipNpcIds?.has(npc.id)) {
      runNpcAction(tx, world.id, world.seed, clockHour, npc, now);
    }
  }

  if (clockHour % 6 === 0) {
    for (const resource of tx.select().from(worldResources)
      .where(eq(worldResources.worldId, world.id)).all()) {
      const updated = Math.min(resource.capacity, resource.quantity + resource.regenerationPerCycle);
      tx.update(worldResources).set({ quantity: updated, updatedAt: now })
        .where(eq(worldResources.id, resource.id)).run();
      if (updated <= Math.max(1, Math.floor(resource.capacity * 0.2))) {
        recordWorldEventIfAbsentTx(tx, {
          worldId: world.id,
          locationId: resource.locationId,
          eventType: "resource-shortage",
          title: resource.resourceId.replace(/-/g, " ") + " running low",
          description: resource.resourceId.replace(/-/g, " ") + " remains scarce despite natural recovery.",
          clockHour,
          now,
        }, 12);
      }
    }

    for (const market of tx.select().from(worldMarkets)
      .where(eq(worldMarkets.worldId, world.id)).all()) {
      // Stock, supply, and demand now move only through production and purchases.
      // Time passing alone must not manufacture goods or distort market pressure.
      const currentPrice = calculateMarketPrice(market.basePrice, market.supply, market.demand);
      tx.update(worldMarkets).set({
        currentPrice,
        updatedAt: now,
      }).where(eq(worldMarkets.id, market.id)).run();
      if (market.stock <= Math.max(1, Math.floor(market.demand * 0.08))) {
        const itemName = market.itemId.replace(/-/g, " ");
        recordWorldEventIfAbsentTx(tx, {
          worldId: world.id,
          locationId: market.locationId,
          eventType: "market-shortage",
          title: itemName + " running low",
          description: "The local market has only " + market.stock + " " + itemName
            + " remaining; prices reflect actual supply and demand.",
          clockHour,
          now,
        }, 12);
      }
    }
    spreadLocalRumors(tx, world.id, clockHour, now);
  }

  if (clockHour % 24 === 0) {
    for (const market of tx.select().from(worldMarkets).where(eq(worldMarkets.worldId, world.id)).all()) {
      const demand = moveMarketDemandTowardSupply(market.demand, market.supply);
      if (demand !== market.demand) {
        tx.update(worldMarkets).set({
          demand,
          currentPrice: calculateMarketPrice(market.basePrice, market.supply, demand),
          updatedAt: now,
        }).where(eq(worldMarkets.id, market.id)).run();
      }
    }
    updateEnvironment(tx, world.id, world.seed, clockHour, now);
    archiveOldWorldEventsTx(tx, world.id, clockHour, now);
  }
}

function simulateHours(
  db: GameDatabase,
  worldId: string,
  hours: number,
  lastSimulatedAt: Date,
  schedulerOwnerToken?: string,
): void {
  db.transaction((tx) => {
    if (schedulerOwnerToken) {
      const leaseNow = new Date();
      const renewed = tx.update(appMetadata).set({
        updatedAt: new Date(leaseNow.getTime() + WORLD_SCHEDULER_LOCK_LEASE_MS),
      }).where(and(
        eq(appMetadata.key, WORLD_SCHEDULER_LOCK_KEY),
        eq(appMetadata.value, schedulerOwnerToken),
        sql`${appMetadata.updatedAt} > ${leaseNow.getTime()}`,
      )).run();
      if (renewed.changes !== 1) {
        throw new Error("World scheduler lease expired or ownership was lost before simulation.");
      }
    }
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
  schedulerOwnerToken?: string,
): { hours: number; skippedHours: number } {
  ensureWorld(db, now);
  const current = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!current) throw new Error("The seeded world could not be loaded.");
  const result = getOfflineAdvanceHours(current.lastSimulatedAt, now);
  if (result.hours === 0) return result;

  const nextLastSimulatedAt = result.skippedHours > 0
    ? now
    : new Date(current.lastSimulatedAt.getTime() + result.hours * HOUR_MS);
  simulateHours(db, current.id, result.hours, nextLastSimulatedAt, schedulerOwnerToken);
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

export function runWorldAction<T>(
  hours: number,
  action: (tx: GameTransaction, world: WorldRow) => T,
  db: GameDatabase = getDatabase(),
  now = new Date(),
  options: { skipNpcIds?: readonly string[] } = {},
): T {
  if (!Number.isSafeInteger(hours) || hours < 1 || hours > MAX_MANUAL_ADVANCE_HOURS) {
    throw new RangeError("A player action must advance between 1 and " + MAX_MANUAL_ADVANCE_HOURS + " world hours.");
  }
  ensureWorld(db, now);
  catchUpWorld(db, now);
  const skipNpcIds = options.skipNpcIds?.length ? new Set(options.skipNpcIds) : undefined;
  return db.transaction((tx) => {
    const world = loadWorldRow(tx, WORLD_ID);
    const result = action(tx, world);
    for (let offset = 1; offset <= hours; offset += 1) {
      runWorldTick(tx, world, world.clockHour + offset, now, skipNpcIds);
    }
    tx.update(worlds).set({
      clockHour: world.clockHour + hours,
      lastSimulatedAt: now,
      updatedAt: now,
    }).where(eq(worlds.id, world.id)).run();
    return result;
  });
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
