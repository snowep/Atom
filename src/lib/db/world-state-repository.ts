import {
  applyWorldEvents,
  createWorldState,
  type WorldState,
} from "@/jianghu/world-simulation";
import { places } from "@/jianghu/engine";
import type { ResourceNode } from "@/jianghu/world-simulation";
import { loadWorldEventsAfter } from "./repository";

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

export function rebuildPersistedWorldState(
  seed?: Parameters<typeof createWorldState>[0],
): RebuiltWorldState {
  const events = loadWorldEventsAfter(0);
  const state = applyWorldEvents(createWorldState({
    ...(seed ?? {}),
    resources: { ...authoredResourceSeed, ...(seed?.resources ?? {}) },
  }), events);
  return {
    state,
    replayedEventCount: events.length,
    lastSequence: state.lastSequence,
  };
}
