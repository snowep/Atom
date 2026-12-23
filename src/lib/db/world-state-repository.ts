import {
  applyWorldEvents,
  createWorldState,
  type WorldState,
} from "@/jianghu/world-simulation";
import { places } from "@/jianghu/engine";
import type { ResourceNode } from "@/jianghu/world-simulation";
import { loadWorldEventsAfter } from "./repository";
import { getLocalDatabase } from "./database";
import { getWorldStateCacheRevision } from "./world-state-cache";

export type RebuiltWorldState = {
  state: WorldState;
  replayedEventCount: number;
  lastSequence: number;
};

/**
 * Rebuilds deterministic world projections from the durable SQLite event log.
 * The seed is the authored/static world baseline; all player/world changes are
 * replayed in authoritative sequence order.
 */
const authoredResourceSeed: Record<string, ResourceNode> = {};
for (const [placeId, place] of Object.entries(places)) {
  for (const resource of place.resources) {
    authoredResourceSeed[`${placeId}:${resource}`] = {
      speciesId: resource,
      stock: 100,
      capacity: 100,
      regrowthIntervalTicks: 240,
      lastRegrowthTick: 0,
    };
  }
}

type WorldStateCache = {
  database: ReturnType<typeof getLocalDatabase>["sqlite"];
  state: WorldState;
  revision: number;
};

let defaultWorldStateCache: WorldStateCache | undefined;

/**
 * Replays only events newer than the in-process projection cursor.
 * Custom seeds intentionally bypass the cache because their identity cannot
 * be safely inferred from object contents. A process restart naturally causes
 * a full replay from the durable event log.
 */
export function rebuildPersistedWorldState(
  seed?: Parameters<typeof createWorldState>[0],
): RebuiltWorldState {
  const database = getLocalDatabase().sqlite;
  const useCache = seed === undefined;
  const cacheRevision = getWorldStateCacheRevision();
  const cached = useCache
    && defaultWorldStateCache?.database === database
    && defaultWorldStateCache.revision === cacheRevision
    ? defaultWorldStateCache
    : undefined;
  const previousState = cached?.state;
  const events = loadWorldEventsAfter(previousState?.lastSequence ?? 0);
  const state = applyWorldEvents(
    previousState ?? createWorldState(seed ?? { resources: authoredResourceSeed }),
    events,
  );

  if (useCache) {
    defaultWorldStateCache = { database, state, revision: cacheRevision };
  }

  return {
    state: structuredClone(state),
    replayedEventCount: events.length,
    lastSequence: state.lastSequence,
  };
}
