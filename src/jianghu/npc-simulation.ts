import {
  advanceLivingWorld,
  createInitialLivingWorldState,
  type LivingActorSeed,
  type LivingWorldState,
} from "./living-world";
import { initialLivingActorSeeds } from "./engine";
import type { NpcPolicyTrace } from "./npc-policy";

export const NPC_SIMULATION_TRACE_SCHEMA = "atom-npc-decision-v1";
export const NPC_SIMULATION_SUMMARY_SCHEMA = "atom-npc-episode-v1";

const GAME_MINUTES_PER_STEP = 30;
const REAL_MILLISECONDS_PER_STEP = 1;
const MAX_ACTOR_SEEDS = 400;
const MAX_EPISODES = 100;
const MAX_GAME_DAYS = 365;
const MAX_TOTAL_SIMULATED_DAYS = 3_650;

export type NpcSimulationTraceRecord = {
  schemaVersion: typeof NPC_SIMULATION_TRACE_SCHEMA;
  episodeIndex: number;
  worldSeed: number;
  trace: NpcPolicyTrace;
};

export type NpcSimulationEpisodeSummary = {
  schemaVersion: typeof NPC_SIMULATION_SUMMARY_SCHEMA;
  episodeIndex: number;
  worldSeed: number;
  startWorldMinute: number;
  endWorldMinute: number;
  simulatedGameDays: number;
  actorCount: number;
  aliveNpcCount: number;
  deadNpcCount: number;
  missingNpcCount: number;
  activeThreatCount: number;
  decisionTraceCount: number;
  traceBufferSizeAtEnd: number;
  eventCounts: Record<string, number>;
};

export type HeadlessNpcSimulationOptions = {
  episodes?: number;
  gameDays?: number;
  startingSeed?: number;
  actorSeeds?: readonly LivingActorSeed[];
  onTrace?: (record: NpcSimulationTraceRecord) => void;
  onEpisodeComplete?: (summary: NpcSimulationEpisodeSummary) => void;
};

function assertIntegerInRange(value: number, name: string, min: number, max: number): void {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(name + " must be a whole number between " + min + " and " + max + ".");
  }
}

function traceKey(trace: NpcPolicyTrace): string {
  return trace.actorId + ":" + trace.decisionIndex + ":" + trace.worldMinute + ":" + trace.policyVersion;
}

function validateActorSeeds(actorSeeds: readonly LivingActorSeed[]): void {
  if (actorSeeds.length > MAX_ACTOR_SEEDS) {
    throw new Error("At most " + MAX_ACTOR_SEEDS + " additional actor seeds are supported per episode.");
  }
  const ids = new Set<string>(["iron-tusk-boar-king"]);
  for (const actor of actorSeeds) {
    if (!actor.id.trim()) throw new Error("Every simulation actor requires a non-empty ID.");
    if (ids.has(actor.id)) throw new Error("Duplicate simulation actor ID: " + actor.id);
    ids.add(actor.id);
    if (!Number.isFinite(actor.decisionIntervalMinutes ?? 180) || (actor.decisionIntervalMinutes ?? 180) < 30) {
      throw new Error("Actor " + actor.id + " must have a decision interval of at least 30 minutes.");
    }
  }
}

/**
 * Runs isolated, accelerated world episodes through the production reducer.
 * The 30-minute step keeps newly-created trace volume below the reducer's 512-row
 * rolling buffer for the supported actor count, allowing every trace to be exported.
 */
export function runHeadlessNpcSimulation(
  options: HeadlessNpcSimulationOptions = {},
): NpcSimulationEpisodeSummary[] {
  const episodes = options.episodes ?? 1;
  const gameDays = options.gameDays ?? 1;
  const startingSeed = options.startingSeed ?? 739_391;

  assertIntegerInRange(episodes, "episodes", 1, MAX_EPISODES);
  assertIntegerInRange(gameDays, "gameDays", 1, MAX_GAME_DAYS);
  assertIntegerInRange(startingSeed, "startingSeed", 0, 0xffff_ffff);
  if (startingSeed + episodes - 1 > 0xffff_ffff) {
    throw new Error("Episode seeds must remain within the unsigned 32-bit range.");
  }
  if (episodes * gameDays > MAX_TOTAL_SIMULATED_DAYS) {
    throw new Error("The combined simulation horizon cannot exceed " + MAX_TOTAL_SIMULATED_DAYS + " game days.");
  }

  const actorSeeds = options.actorSeeds ?? initialLivingActorSeeds();
  validateActorSeeds(actorSeeds);

  const summaries: NpcSimulationEpisodeSummary[] = [];
  const rules = {
    realMillisecondsPerCombatTurn: Number.MAX_SAFE_INTEGER,
    gameMinutesPerRealMinute: GAME_MINUTES_PER_STEP * 60_000,
    maxCatchUpRealMilliseconds: REAL_MILLISECONDS_PER_STEP,
  };
  const stepsPerDay = (24 * 60) / GAME_MINUTES_PER_STEP;
  const totalSteps = gameDays * stepsPerDay;

  for (let episodeIndex = 0; episodeIndex < episodes; episodeIndex += 1) {
    const worldSeed = startingSeed + episodeIndex;
    let state: LivingWorldState = createInitialLivingWorldState(0, actorSeeds);
    state.worldSeed = worldSeed;

    const startWorldMinute = state.worldMinute;
    const seenTraceKeys = new Set<string>();
    const seenEventIds = new Set(state.events.map((event) => event.id));
    const eventCounts: Record<string, number> = {};
    let decisionTraceCount = 0;
    let nowMs = state.lastRealTimeMs;

    for (let step = 0; step < totalSteps; step += 1) {
      nowMs += REAL_MILLISECONDS_PER_STEP;
      const next = advanceLivingWorld(state, nowMs, rules);

      for (const trace of next.npcDecisionTraces ?? []) {
        const key = traceKey(trace);
        if (seenTraceKeys.has(key)) continue;
        seenTraceKeys.add(key);
        decisionTraceCount += 1;
        options.onTrace?.({
          schemaVersion: NPC_SIMULATION_TRACE_SCHEMA,
          episodeIndex,
          worldSeed,
          trace: structuredClone(trace),
        });
      }

      for (const event of next.events) {
        if (seenEventIds.has(event.id)) continue;
        seenEventIds.add(event.id);
        eventCounts[event.kind] = (eventCounts[event.kind] ?? 0) + 1;
      }

      state = next;
    }

    const actors = Object.values(state.actors);
    const npcActors = actors.filter((actor) => actor.kind === "npc");
    const summary: NpcSimulationEpisodeSummary = {
      schemaVersion: NPC_SIMULATION_SUMMARY_SCHEMA,
      episodeIndex,
      worldSeed,
      startWorldMinute,
      endWorldMinute: state.worldMinute,
      simulatedGameDays: (state.worldMinute - startWorldMinute) / (24 * 60),
      actorCount: actors.length,
      aliveNpcCount: npcActors.filter((actor) => actor.status === "alive").length,
      deadNpcCount: npcActors.filter((actor) => actor.status === "dead").length,
      missingNpcCount: npcActors.filter((actor) => actor.status === "missing").length,
      activeThreatCount: Object.values(state.threats).filter((threat) => threat.status === "active" || threat.status === "engaged").length,
      decisionTraceCount,
      traceBufferSizeAtEnd: state.npcDecisionTraces?.length ?? 0,
      eventCounts: Object.fromEntries(Object.entries(eventCounts).sort(([a], [b]) => a.localeCompare(b))),
    };
    summaries.push(summary);
    options.onEpisodeComplete?.(structuredClone(summary));
  }

  return summaries;
}
