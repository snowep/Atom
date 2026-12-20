import {
  applyWorldEvents,
  createWorldState,
  type WorldState,
} from "@/jianghu/world-simulation";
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
export function rebuildPersistedWorldState(
  seed?: Parameters<typeof createWorldState>[0],
): RebuiltWorldState {
  const events = loadWorldEventsAfter(0);
  const state = applyWorldEvents(createWorldState(seed), events);
  return {
    state,
    replayedEventCount: events.length,
    lastSequence: state.lastSequence,
  };
}
