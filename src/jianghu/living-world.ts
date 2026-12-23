import { advanceCalendarByRealMilliseconds, GAME_TIME_SCALE } from "./character-lifecycle";
import { fingerprintNpcPolicyObservation, rankNpcPolicyActions, type NpcPolicyCandidate, type NpcPolicyObservation, type NpcPolicyScorer, type NpcPolicyTrace } from "./npc-policy";

export type LivingWorldEventKind =
  | "combat.idle-damage"
  | "threat.advanced"
  | "settlement.attacked"
  | "npc.killed"
  | "npc.missing"
  | "npc.returned"
  | "actor.injured"
  | "quest.branch-changed"
  | "actor.moved"
  | "actor.rested"
  | "actor.foraged"
  | "actor.interacted"
  | "actor.fled"
  | "actor.killed";

export type LivingWorldEvent = {
  id: string;
  minute: number;
  kind: LivingWorldEventKind;
  actorId: string;
  targetId: string;
  summary: string;
};

export type LivingActorKind = "npc" | "monster" | "wildlife" | "faction-agent";
export type LivingActorStatus = "alive" | "dead" | "missing";
export type LivingPhase = "morning" | "afternoon" | "evening" | "night";

export type LivingActorBehavior = {
  aggression: number;
  caution: number;
  curiosity: number;
  sociability: number;
  territoriality: number;
  fearfulness: number;
  hungerDrive: number;
  wanderlust: number;
};

export type LivingActorNeeds = {
  hunger: number;
  fatigue: number;
  fear: number;
};

export type LivingActorSeed = {
  id: string;
  name: string;
  kind: LivingActorKind;
  initialStatus?: LivingActorStatus;
  homeLocationId: string;
  locationId: string;
  present?: boolean;
  schedule?: Partial<Record<LivingPhase, string | null>>;
  scheduleOverrides?: Array<{ flag: string; schedule: Partial<Record<LivingPhase, string | null>> }>;
  behavior: LivingActorBehavior;
  needs?: Partial<LivingActorNeeds>;
  relationships?: Record<string, number>;
  exposure?: number;
  defense?: number;
  health?: number;
  maxHealth?: number;
  decisionIntervalMinutes?: number;
  targetLocationId?: string;
  targetQuestId?: string;
  occupation?: string;
  factionId?: string;
  householdId?: string;
  background?: string;
  ageAtWorldStart?: number;
  injurySeverity?: number;
  injuryTreated?: boolean;
};

export type LivingActor = LivingActorSeed & {
  status: LivingActorStatus;
  present: boolean;
  needs: LivingActorNeeds;
  relationships: Record<string, number>;
  memories: Array<{ minute: number; kind: string; summary: string; relatedActorId?: string }>;
  health: number;
  maxHealth: number;
  exposure: number;
  defense: number;
  nextDecisionMinute: number;
  decisionIndex: number;
  decisionIntervalMinutes: number;
  engaged: boolean;
};

export type LivingThreat = {
  id: string;
  name: string;
  status: "active" | "engaged" | "defeated" | "escaped";
  locationId: string;
  destinationId?: string;
  pressure: number;
  attackPower: number;
  nextAdvanceMinute: number;
  intervalMinutes: number;
  /** Retained for old saves; casualties are now evaluated against living actors actually present. */
  protectedNpcIds: string[];
  casualtyCount?: number;
  questId?: string;
  successBranch?: string;
  failureBranch?: string;
  attackChanceBasisPoints?: number;
};

export type LivingCombat = {
  active: boolean;
  enemyId: string;
  enemyName: string;
  enemyDamage: number;
  lastPlayerActionAtMs: number;
  nextIdleDamageAtMs: number;
};

export type LivingNpcDeathConsequence = {
  npcId: string;
  status: "dead" | "missing";
  summary: string;
  questBranches?: Record<string, string>;
  /** Probability from 0 to 10,000 basis points. Omitted legacy values default to 100%. */
  chanceBasisPoints?: number;
  /** Apply only when the deceased actor had at least this relationship score with the target. */
  requiredRelationship?: number;
};

export type LivingLocation = {
  id: string;
  links: string[];
  foodAvailability: number;
  safety: number;
  defense: number;
  population: number;
  disturbance: number;
};

export type LivingWorldState = {
  lastRealTimeMs: number;
  worldMinute: number;
  elapsedRemainderMs: number;
  worldSeed: number;
  playerHealth: number;
  playerDead: boolean;
  combat: LivingCombat | null;
  actors: Record<string, LivingActor>;
  threats: Record<string, LivingThreat>;
  locations: Record<string, LivingLocation>;
  npcStatus: Record<string, "alive" | "dead" | "missing">;
  npcDeathConsequences: Record<string, LivingNpcDeathConsequence[]>;
  questBranches: Record<string, string>;
  attackedSettlements: string[];
  events: LivingWorldEvent[];
  /** Recent policy provenance is persisted with the world; absent in legacy saves. */
  npcDecisionTraces?: NpcPolicyTrace[];
};

export type LivingWorldRules = {
  realMillisecondsPerCombatTurn: number;
  gameMinutesPerRealMinute: number;
  maxCatchUpRealMilliseconds: number;
};

export type LivingWorldContext = {
  flags?: readonly string[];
  npcPolicy?: NpcPolicyScorer;
};

const DEFAULT_RULES: LivingWorldRules = {
  realMillisecondsPerCombatTurn: 600_000,
  gameMinutesPerRealMinute: GAME_TIME_SCALE,
  maxCatchUpRealMilliseconds: 30 * 24 * 60 * 60 * 1000,
};

const MAX_LIVING_WORLD_EVENTS = 2_000;
const MAX_NPC_POLICY_TRACES = 512;

function isNpcPolicyTrace(value: unknown): value is NpcPolicyTrace {
  if (!value || typeof value !== "object") return false;
  const trace = value as Partial<NpcPolicyTrace>;
  return typeof trace.actorId === "string"
    && Number.isSafeInteger(trace.decisionIndex) && Number(trace.decisionIndex) >= 0
    && Number.isSafeInteger(trace.worldMinute) && Number(trace.worldMinute) >= 0
    && typeof trace.policyVersion === "string"
    && typeof trace.observationFingerprint === "string"
    && Array.isArray(trace.knownFactIds) && trace.knownFactIds.every((id) => typeof id === "string")
    && Array.isArray(trace.goalIds) && trace.goalIds.every((id) => typeof id === "string")
    && Array.isArray(trace.candidateActionIds) && trace.candidateActionIds.length > 0
    && trace.candidateActionIds.every((id) => typeof id === "string")
    && Array.isArray(trace.ranking) && trace.ranking.every((entry) => !!entry
      && typeof entry.actionId === "string" && Number.isFinite(entry.score)
      && Array.isArray(entry.reasons) && entry.reasons.every((reason) => typeof reason === "string"))
    && typeof trace.selectedActionId === "string"
    && trace.candidateActionIds.includes(trace.selectedActionId)
    && typeof trace.fallbackUsed === "boolean";
}

const eventIdsByState = new WeakMap<LivingWorldState, Set<string>>();

const LOCATION_SEEDS: LivingLocation[] = [
  { id: "village", links: ["forest", "market", "valley"], foodAvailability: 55, safety: 72, defense: 68, population: 45, disturbance: 12 },
  { id: "forest", links: ["village", "valley", "shrine"], foodAvailability: 88, safety: 42, defense: 12, population: 8, disturbance: 18 },
  { id: "valley", links: ["village", "forest", "sect", "mountain-pass", "hidden-grove"], foodAvailability: 72, safety: 48, defense: 10, population: 5, disturbance: 8 },
  { id: "sect", links: ["valley", "market"], foodAvailability: 45, safety: 88, defense: 86, population: 65, disturbance: 15 },
  { id: "shrine", links: ["forest", "mountain-pass"], foodAvailability: 12, safety: 28, defense: 24, population: 0, disturbance: 6 },
  { id: "market", links: ["village", "sect", "river-town"], foodAvailability: 60, safety: 62, defense: 38, population: 85, disturbance: 32 },
  { id: "river-town", links: ["market", "mountain-pass"], foodAvailability: 72, safety: 52, defense: 40, population: 60, disturbance: 26 },
  { id: "mountain-pass", links: ["river-town", "valley", "shrine", "abandoned-mine", "hidden-grove"], foodAvailability: 25, safety: 30, defense: 12, population: 2, disturbance: 10 },
  { id: "abandoned-mine", links: ["mountain-pass"], foodAvailability: 8, safety: 24, defense: 18, population: 1, disturbance: 22 },
  { id: "hidden-grove", links: ["mountain-pass", "valley"], foodAvailability: 58, safety: 64, defense: 20, population: 0, disturbance: 2 },
];

function clamp(value: number, minimum = 0, maximum = 100): number {
  return Math.max(minimum, Math.min(maximum, Math.round(value)));
}

function basisPoints(value: number): number {
  return Math.max(0, Math.min(10_000, Math.round(value)));
}

/** Stable hash: the same actor, decision slot and world seed always produces the same roll. */
function decisionRoll(worldSeed: number, actorId: string, decisionIndex: number, minute: number, purpose: string): number {
  const input = worldSeed + "|" + actorId + "|" + decisionIndex + "|" + minute + "|" + purpose;
  let hash = 2_166_136_261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0) % 10_000;
}

function phaseAt(minute: number): LivingPhase {
  const hour = Math.floor((minute % 1_440) / 60);
  return hour >= 5 && hour < 11 ? "morning" : hour >= 11 && hour < 17 ? "afternoon" : hour >= 17 && hour < 21 ? "evening" : "night";
}

type LivingWorldEventIdentity = Pick<LivingWorldEvent, "kind" | "actorId" | "targetId" | "minute">;

function eventId(event: LivingWorldEventIdentity): string {
  return event.kind + ":" + event.actorId + ":" + event.targetId + ":" + event.minute;
}

function eventIdsFor(state: LivingWorldState): Set<string> {
  let ids = eventIdsByState.get(state);
  if (!ids) {
    ids = new Set(state.events.map((entry) => entry.id));
    eventIdsByState.set(state, ids);
  }
  return ids;
}

function hasEvent(state: LivingWorldState, event: LivingWorldEventIdentity): boolean {
  return eventIdsFor(state).has(eventId(event));
}

function appendEvent(state: LivingWorldState, event: Omit<LivingWorldEvent, "id">): void {
  const id = eventId(event);
  const ids = eventIdsFor(state);
  if (ids.has(id)) return;
  state.events.push({ ...event, id });
  ids.add(id);
  while (state.events.length > MAX_LIVING_WORLD_EVENTS) {
    const removed = state.events.shift();
    if (removed) ids.delete(removed.id);
  }
}

function addMemory(actor: LivingActor, minute: number, kind: string, summary: string, relatedActorId?: string): void {
  actor.memories.push({ minute, kind, summary, relatedActorId });
  actor.memories = actor.memories.slice(-20);
}

function locationOf(state: LivingWorldState, id: string): LivingLocation {
  return state.locations[id] ?? { id, links: [], foodAvailability: 20, safety: 25, defense: 10, population: 0, disturbance: 0 };
}

function nextStep(state: LivingWorldState, from: string, to: string): string | null {
  if (from === to) return null;
  const queue: Array<{ id: string; first: string }> = [];
  const visited = new Set([from]);
  for (const neighbor of locationOf(state, from).links.slice().sort()) {
    if (!visited.has(neighbor)) {
      visited.add(neighbor);
      queue.push({ id: neighbor, first: neighbor });
    }
  }
  while (queue.length) {
    const current = queue.shift()!;
    if (current.id === to) return current.first;
    for (const neighbor of locationOf(state, current.id).links.slice().sort()) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      queue.push({ id: neighbor, first: current.first });
    }
  }
  return null;
}

function defaultBehavior(kind: LivingActorKind): LivingActorBehavior {
  if (kind === "npc") return { aggression: 8, caution: 58, curiosity: 42, sociability: 55, territoriality: 12, fearfulness: 38, hungerDrive: 48, wanderlust: 22 };
  if (kind === "wildlife") return { aggression: 28, caution: 66, curiosity: 48, sociability: 35, territoriality: 42, fearfulness: 60, hungerDrive: 76, wanderlust: 48 };
  if (kind === "faction-agent") return { aggression: 46, caution: 52, curiosity: 35, sociability: 42, territoriality: 54, fearfulness: 34, hungerDrive: 40, wanderlust: 24 };
  return { aggression: 58, caution: 42, curiosity: 40, sociability: 12, territoriality: 62, fearfulness: 26, hungerDrive: 66, wanderlust: 32 };
}

function createActor(seed: LivingActorSeed, startMinute: number): LivingActor {
  const interval = Math.max(30, Math.floor(seed.decisionIntervalMinutes ?? (seed.kind === "npc" ? 60 : 180)));
  return {
    ...structuredClone(seed),
    status: seed.initialStatus ?? "alive",
    present: seed.initialStatus === "dead" || seed.initialStatus === "missing" ? false : seed.present ?? true,
    needs: { hunger: 18, fatigue: 8, fear: 0, ...seed.needs },
    relationships: { ...(seed.relationships ?? {}) },
    memories: [],
    health: seed.initialStatus === "dead" ? 0 : Math.max(1, seed.health ?? 100),
    maxHealth: Math.max(1, seed.maxHealth ?? seed.health ?? 100),
    exposure: clamp(seed.exposure ?? (seed.kind === "npc" ? 45 : 55)),
    defense: clamp(seed.defense ?? (seed.kind === "npc" ? 42 : 25)),
    behavior: { ...defaultBehavior(seed.kind), ...seed.behavior },
    nextDecisionMinute: startMinute + interval,
    decisionIndex: 0,
    decisionIntervalMinutes: interval,
    engaged: false,
  };
}

function migrateThreat(raw: Partial<LivingThreat> & { id?: string; name?: string }, actor?: LivingActor): LivingThreat | null {
  if (typeof raw.id !== "string" || typeof raw.name !== "string") return null;
  return {
    id: raw.id,
    name: raw.name,
    status: raw.status === "engaged" || raw.status === "defeated" || raw.status === "escaped" ? raw.status : "active",
    locationId: typeof raw.locationId === "string" ? raw.locationId : actor?.locationId ?? "forest",
    destinationId: typeof raw.destinationId === "string" ? raw.destinationId : undefined,
    pressure: Number.isFinite(raw.pressure) ? Math.max(0, Number(raw.pressure)) : 0,
    attackPower: Number.isFinite(raw.attackPower) ? Math.max(1, Number(raw.attackPower)) : 25,
    nextAdvanceMinute: Number.isSafeInteger(raw.nextAdvanceMinute) ? Number(raw.nextAdvanceMinute) : (actor?.nextDecisionMinute ?? 660),
    intervalMinutes: Number.isSafeInteger(raw.intervalMinutes) ? Math.max(30, Number(raw.intervalMinutes)) : (actor?.decisionIntervalMinutes ?? 180),
    protectedNpcIds: Array.isArray(raw.protectedNpcIds) ? raw.protectedNpcIds.filter((id): id is string => typeof id === "string") : [],
    casualtyCount: Number.isSafeInteger(raw.casualtyCount) ? Math.max(0, Number(raw.casualtyCount)) : undefined,
    questId: typeof raw.questId === "string" ? raw.questId : undefined,
    successBranch: typeof raw.successBranch === "string" ? raw.successBranch : undefined,
    failureBranch: typeof raw.failureBranch === "string" ? raw.failureBranch : undefined,
    attackChanceBasisPoints: basisPoints(Number.isFinite(raw.attackChanceBasisPoints) ? Number(raw.attackChanceBasisPoints) : 3_500),
  };
}

const BOAR_ACTOR: LivingActorSeed = {
  id: "iron-tusk-boar-king",
  name: "Iron-Tusk Boar King",
  kind: "monster",
  homeLocationId: "forest",
  locationId: "forest",
  targetLocationId: "village",
  behavior: { aggression: 82, caution: 42, curiosity: 28, sociability: 0, territoriality: 76, fearfulness: 24, hungerDrive: 62, wanderlust: 18 },
  needs: { hunger: 58, fatigue: 12, fear: 0 },
  exposure: 78,
  defense: 58,
  health: 68,
  maxHealth: 68,
  decisionIntervalMinutes: 180,
};

export function createInitialLivingWorldState(nowMs = 0, actorSeeds: readonly LivingActorSeed[] = []): LivingWorldState {
  const startMinute = 480;
  const seeded = [BOAR_ACTOR, ...actorSeeds];
  const actors = Object.fromEntries(seeded.map((seed) => [seed.id, createActor(seed, startMinute)]));
  const npcStatus = Object.fromEntries(seeded.filter((seed) => seed.kind === "npc").map((seed) => [seed.id, seed.initialStatus === "dead" ? "dead" as const : seed.initialStatus === "missing" ? "missing" as const : "alive" as const]));
  return {
    lastRealTimeMs: nowMs,
    worldMinute: startMinute,
    elapsedRemainderMs: 0,
    worldSeed: 739391,
    playerHealth: 100,
    playerDead: false,
    combat: null,
    actors,
    threats: {
      "iron-tusk-boar-king": {
        id: "iron-tusk-boar-king",
        name: "Iron-Tusk Boar King",
        status: "active",
        locationId: "forest",
        destinationId: "village",
        pressure: 0,
        attackPower: 50,
        nextAdvanceMinute: startMinute + 180,
        intervalMinutes: 180,
        protectedNpcIds: ["lin", "herbalist", "grandmother"],
        casualtyCount: 1,
        questId: "herbalist",
        successBranch: "boar-king-defeated",
        failureBranch: "willowbank-attacked",
        attackChanceBasisPoints: 3_500,
      },
    },
    locations: Object.fromEntries(LOCATION_SEEDS.map((location) => [location.id, structuredClone(location)])),
    npcStatus: { ...npcStatus, ...(Object.keys(npcStatus).length === 0 ? { lin: "alive", herbalist: "alive", grandmother: "alive" } : {}) },
    npcDeathConsequences: {
      lin: [{
        npcId: "herbalist",
        status: "missing",
        summary: "Mei Qinglan left to search for Lin Zhaoyu after learning he was missing or dead.",
        questBranches: { "disciple-training": "mentor-absent" },
        chanceBasisPoints: 7_000,
        requiredRelationship: 50,
      }],
    },
    questBranches: {},
    attackedSettlements: [],
    events: [],
    npcDecisionTraces: [],
  };
}

function actorDecision(state: LivingWorldState, actor: LivingActor, minute: number, context: LivingWorldContext): void {
  if (actor.status !== "alive" || actor.engaged) return;
  actor.decisionIndex += 1;
  const roll = (purpose: string) => decisionRoll(state.worldSeed, actor.id, actor.decisionIndex, minute, purpose);
  actor.needs.hunger = clamp(actor.needs.hunger + actor.decisionIntervalMinutes / 45);
  actor.needs.fatigue = clamp(actor.needs.fatigue + actor.decisionIntervalMinutes / 90);
  actor.needs.fear = clamp(actor.needs.fear - actor.decisionIntervalMinutes / 120);

  if (actor.kind === "npc") {
    const phase = phaseAt(minute);
    const rescueSite = actor.id === "lin" && context.flags?.includes("lin-at-shrine") && !context.flags?.includes("lin-rescued");
    if (rescueSite) {
      actor.present = true;
      actor.locationId = "shrine";
      actor.schedule = { morning: "shrine", afternoon: "shrine", evening: "shrine", night: "shrine" };
      actor.injurySeverity ??= 25;
      if (context.flags?.includes("lin-treated") && !actor.injuryTreated) {
        actor.injurySeverity = Math.max(5, actor.injurySeverity - 20);
        actor.injuryTreated = true;
        addMemory(actor, minute, "treatment", "His injured ankle was treated at the ruined shrine.", "player");
      }
      actor.injurySeverity = clamp(actor.injurySeverity + (actor.injuryTreated ? 1 : 3));
      actor.health = Math.max(0, Math.ceil(actor.maxHealth * (100 - actor.injurySeverity) / 100));
      if (actor.injurySeverity >= 100 || actor.health <= 0) {
        actor.status = "dead";
        actor.present = false;
        actor.health = 0;
        state.npcStatus[actor.id] = "dead";
        appendEvent(state, { minute, kind: "npc.killed", actorId: "untreated-injury", targetId: actor.id,
          summary: actor.name + " died from the injuries sustained at the ruined shrine." });
        applyNpcDeathConsequences(state, actor, minute, roll);
        return;
      }
    }
    const override = actor.scheduleOverrides?.find((entry) => context.flags?.includes(entry.flag));
    const scheduled = rescueSite ? "shrine" : (override?.schedule ?? actor.schedule)?.[phase];
    if (scheduled === null || scheduled === undefined) {
      actor.present = false;
      if (phase === "night") {
        const step = nextStep(state, actor.locationId, actor.homeLocationId);
        if (step) {
          const previous = actor.locationId;
          actor.locationId = step;
          appendEvent(state, { minute, kind: "actor.moved", actorId: actor.id, targetId: step, summary: actor.name + " returned from " + previous + " to rest at home." });
        }
        actor.needs.fatigue = clamp(actor.needs.fatigue - 20);
        actor.needs.fear = clamp(actor.needs.fear - 8);
        appendEvent(state, { minute, kind: "actor.rested", actorId: actor.id, targetId: actor.id, summary: actor.name + " rested during the night." });
      }
      return;
    }
    actor.present = true;
    if (actor.needs.fatigue >= 92 && actor.locationId !== actor.homeLocationId) {
      const step = nextStep(state, actor.locationId, actor.homeLocationId);
      if (step) {
        const previous = actor.locationId;
        actor.locationId = step;
        appendEvent(state, { minute, kind: "actor.moved", actorId: actor.id, targetId: step, summary: actor.name + " left " + previous + " to rest at home." });
      }
    } else if (actor.locationId !== scheduled) {
      const step = nextStep(state, actor.locationId, scheduled);
      if (step) {
        const previous = actor.locationId;
        actor.locationId = step;
        appendEvent(state, { minute, kind: "actor.moved", actorId: actor.id, targetId: step, summary: actor.name + " travelled from " + previous + " toward " + scheduled + "." });
      }
    }
    if (actor.needs.fatigue > 70 && roll("rest") < basisPoints(actor.needs.fatigue * 65)) {
      actor.needs.fatigue = clamp(actor.needs.fatigue - 34);
      appendEvent(state, { minute, kind: "actor.rested", actorId: actor.id, targetId: actor.id, summary: actor.name + " paused to recover." });
    }
    return;
  }

  if (!actor.targetLocationId && (actor.kind === "monster" || actor.kind === "faction-agent")) {
    const localVictims = Object.values(state.actors)
      .filter((other) => other.id !== actor.id && other.status === "alive" && other.present && other.locationId === actor.locationId
        && (other.kind === "npc" || other.kind === "wildlife"))
      .sort((a, b) => (a.defense - a.exposure) - (b.defense - b.exposure) || a.id.localeCompare(b.id));
    const victim = localVictims[0];
    if (victim) {
      const phase = phaseAt(minute);
      const nightModifier = phase === "night" ? 1_200 : phase === "evening" ? 400 : 0;
      const localAttackChance = basisPoints(actor.behavior.aggression * 25 + actor.behavior.hungerDrive * 14
        + actor.needs.hunger * 12 - actor.behavior.caution * 16 - actor.needs.fear * 12 + nightModifier);
      const observation: NpcPolicyObservation = {
        actorId: actor.id,
        decisionIndex: actor.decisionIndex,
        worldMinute: minute,
        role: actor.occupation ?? actor.kind,
        traits: {
          cautious: actor.behavior.caution,
          brave: 100 - actor.behavior.fearfulness,
          curious: actor.behavior.curiosity,
          ambitious: actor.behavior.territoriality,
        },
        needs: actor.needs,
        behavior: actor.behavior,
        knownFactIds: actor.memories.map((memory) => memory.kind + ":" + memory.relatedActorId).filter(Boolean),
        goalIds: [actor.targetQuestId, actor.targetLocationId].filter((goal): goal is string => !!goal),
      };
      const candidates: NpcPolicyCandidate[] = [
        {
          id: "attack:" + victim.id,
          kind: "attack",
          targetId: victim.id,
          features: { danger: clamp(victim.behavior?.aggression ?? 0), goalProgress: actor.targetQuestId ? 15 : 0 },
        },
        {
          id: "avoid:" + victim.id,
          kind: "avoid",
          targetId: victim.id,
          features: { fearReduction: 45, danger: clamp(100 - locationOf(state, actor.locationId).safety) },
        },
      ];
      const policyDecision = rankNpcPolicyActions(observation, candidates, context.npcPolicy);
      const decisionTraces = state.npcDecisionTraces ?? (state.npcDecisionTraces = []);
      decisionTraces.push({
        actorId: actor.id,
        decisionIndex: actor.decisionIndex,
        worldMinute: minute,
        policyVersion: policyDecision.policyVersion,
        observationFingerprint: fingerprintNpcPolicyObservation(observation),
        knownFactIds: [...observation.knownFactIds].sort(),
        goalIds: [...observation.goalIds].sort(),
        candidateActionIds: candidates.map((candidate) => candidate.id),
        ranking: policyDecision.ranking.map((entry) => ({ ...entry, reasons: [...entry.reasons] })),
        selectedActionId: policyDecision.selectedActionId,
        fallbackUsed: policyDecision.fallbackUsed,
      });
      if (decisionTraces.length > MAX_NPC_POLICY_TRACES) {
        decisionTraces.splice(0, decisionTraces.length - MAX_NPC_POLICY_TRACES);
      }
      if (policyDecision.selectedActionId === "attack:" + victim.id
        && roll("local-attack:" + victim.id) < localAttackChance) {
        const damage = Math.max(1, Math.floor(actor.maxHealth / 14) + Math.floor(actor.behavior.aggression / 18));
        victim.health = Math.max(0, victim.health - damage);
        victim.needs.fear = clamp(victim.needs.fear + 38);
        const killed = victim.health <= 0;
        if (killed) {
          victim.status = "dead";
          victim.present = false;
          if (victim.kind === "npc") state.npcStatus[victim.id] = "dead";
          appendEvent(state, { minute, kind: victim.kind === "npc" ? "npc.killed" : "actor.killed", actorId: actor.id, targetId: victim.id,
            summary: actor.name + " killed " + victim.name + " in " + actor.locationId + "." });
          if (victim.kind === "npc") applyNpcDeathConsequences(state, victim, minute, roll);
        } else {
          appendEvent(state, { minute, kind: "actor.injured", actorId: actor.id, targetId: victim.id,
            summary: actor.name + " attacked " + victim.name + " in " + actor.locationId + ", leaving them wounded." });
        }
        actor.needs.hunger = clamp(actor.needs.hunger - 8);
        return;
      }
    }
  }

  if (actor.targetLocationId) {
    const destination = actor.targetLocationId;
    if (actor.locationId !== destination) {
      const localSafety = locationOf(state, actor.locationId).safety;
      const phase = phaseAt(minute);
      const nightModifier = phase === "night" ? 700 : phase === "evening" ? 250 : 0;
      const approachChance = basisPoints(1_100 + actor.behavior.aggression * 48 + actor.behavior.hungerDrive * 14
        + actor.behavior.territoriality * 18 - actor.behavior.caution * 34 - actor.needs.fear * 24 - localSafety * 12 + nightModifier);
      if (roll("approach") < approachChance) {
        const step = nextStep(state, actor.locationId, destination);
        if (step) {
          const previous = actor.locationId;
          actor.locationId = step;
          actor.present = true;
          const threat = state.threats[actor.id];
          if (threat) {
            threat.locationId = step;
            threat.pressure += threat.attackPower;
          }
          appendEvent(state, { minute, kind: "threat.advanced", actorId: actor.id, targetId: step,
            summary: actor.name + " advanced from " + previous + " to " + step + ". Its next action remains uncertain." });
        }
      } else if (actor.needs.hunger > 72 && locationOf(state, actor.locationId).foodAvailability > 24) {
        actor.needs.hunger = clamp(actor.needs.hunger - 31);
        appendEvent(state, { minute, kind: "actor.foraged", actorId: actor.id, targetId: actor.locationId, summary: actor.name + " foraged instead of advancing." });
      } else if (actor.needs.fatigue > 70) {
        actor.needs.fatigue = clamp(actor.needs.fatigue - 35);
        appendEvent(state, { minute, kind: "actor.rested", actorId: actor.id, targetId: actor.locationId, summary: actor.name + " rested rather than advancing." });
      }
    } else {
      const target = locationOf(state, destination);
      const baseChance = state.threats[actor.id]?.attackChanceBasisPoints ?? 3_000;
      const attackChance = basisPoints(baseChance + actor.behavior.aggression * 20 + actor.behavior.hungerDrive * 10
        + actor.needs.hunger * 8 - actor.behavior.caution * 24 - actor.behavior.fearfulness * 9
        - actor.needs.fear * 12 - target.defense * 24);
      if (roll("settlement-attack") < attackChance) {
        if (!state.attackedSettlements.includes(destination)) state.attackedSettlements.push(destination);
        appendEvent(state, { minute, kind: "settlement.attacked", actorId: actor.id, targetId: destination,
          summary: actor.name + " attacked " + destination + ". The outcome for each resident depends on their exposure and the settlement's defenses." });
        resolveSettlementAttack(state, actor, destination, minute, roll);
        const threat = state.threats[actor.id];
        if (threat) {
          threat.status = "escaped";
          if (threat.questId && threat.failureBranch) {
            state.questBranches[threat.questId] = threat.failureBranch;
            appendEvent(state, { minute, kind: "quest.branch-changed", actorId: actor.id, targetId: threat.questId,
              summary: "Quest " + threat.questId + " changed to branch " + threat.failureBranch + " after the settlement was attacked." });
          }
        }
        actor.targetLocationId = undefined;
        actor.needs.fear = clamp(actor.needs.fear + 40);
      } else if (roll("retreat") < basisPoints(actor.behavior.caution * 18 + actor.behavior.fearfulness * 22 + target.defense * 10)) {
        const step = nextStep(state, actor.locationId, actor.homeLocationId);
        if (step) {
          actor.locationId = step;
          appendEvent(state, { minute, kind: "actor.fled", actorId: actor.id, targetId: step, summary: actor.name + " withdrew from " + destination + " without attacking." });
        }
        const threat = state.threats[actor.id];
        if (threat) threat.status = "escaped";
        actor.targetLocationId = undefined;
      }
    }
    return;
  }

  const location = locationOf(state, actor.locationId);
  if (actor.needs.hunger > 36 && location.foodAvailability > 24
    && roll("forage") < basisPoints(actor.behavior.hungerDrive * 55 + actor.needs.hunger * 30)) {
    actor.needs.hunger = clamp(actor.needs.hunger - 38);
    appendEvent(state, { minute, kind: "actor.foraged", actorId: actor.id, targetId: actor.locationId, summary: actor.name + " found food in " + actor.locationId + "." });
    return;
  }
  if (actor.needs.fatigue > 58 && roll("rest") < basisPoints(actor.needs.fatigue * 72)) {
    actor.needs.fatigue = clamp(actor.needs.fatigue - 38);
    appendEvent(state, { minute, kind: "actor.rested", actorId: actor.id, targetId: actor.id, summary: actor.name + " rested and recovered some strength." });
    return;
  }
  if (roll("wander") < basisPoints(actor.behavior.curiosity * 22 + actor.behavior.wanderlust * 28 - actor.behavior.caution * 12)) {
    const links = location.links.slice().sort();
    if (links.length) {
      const step = links[roll("route") % links.length];
      const previous = actor.locationId;
      actor.locationId = step;
      appendEvent(state, { minute, kind: "actor.moved", actorId: actor.id, targetId: step, summary: actor.name + " moved from " + previous + " to " + step + "." });
    }
  }
}

function resolveSettlementAttack(
  state: LivingWorldState,
  attacker: LivingActor,
  settlementId: string,
  minute: number,
  roll: (purpose: string) => number,
): void {
  const settlement = locationOf(state, settlementId);
  const residents = Object.values(state.actors)
    .filter((actor) => actor.kind === "npc" && actor.status === "alive" && actor.present && actor.locationId === settlementId)
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const resident of residents) {
    const casualtyChance = basisPoints(1_000 + attacker.behavior.aggression * 22 + attacker.exposure * 16
      + attacker.needs.hunger * 7 + resident.exposure * 10 - settlement.defense * 28 - resident.defense * 10);
    if (roll("casualty:" + resident.id) < casualtyChance) {
      resident.health = 0;
      resident.status = "dead";
      resident.present = false;
      state.npcStatus[resident.id] = "dead";
      appendEvent(state, { minute, kind: "npc.killed", actorId: attacker.id, targetId: resident.id,
        summary: resident.name + " was killed during the attack on " + settlementId + "." });
      applyNpcDeathConsequences(state, resident, minute, roll);
    } else {
      resident.health = Math.max(1, resident.health - Math.max(1, Math.floor(attacker.exposure / 12)));
      resident.needs.fear = clamp(resident.needs.fear + 55);
      appendEvent(state, { minute, kind: "actor.injured", actorId: attacker.id, targetId: resident.id,
        summary: resident.name + " survived the attack on " + settlementId + " but was injured and frightened." });
      if (roll("flee:" + resident.id) < basisPoints(resident.needs.fear * 45 + resident.behavior.fearfulness * 28)) {
        const step = nextStep(state, settlementId, resident.homeLocationId);
        if (step) {
          resident.locationId = step;
          resident.present = false;
          appendEvent(state, { minute, kind: "actor.fled", actorId: resident.id, targetId: step,
            summary: resident.name + " fled " + settlementId + " to seek safety." });
        }
      }
    }
  }
}

function applyNpcDeathConsequences(state: LivingWorldState, deceased: LivingActor, minute: number, roll: (purpose: string) => number): void {
  const queue = [deceased.id];
  const processed = new Set<string>();
  while (queue.length) {
    const deceasedId = queue.shift()!;
    if (processed.has(deceasedId)) continue;
    processed.add(deceasedId);
    const deceasedActor = state.actors[deceasedId];
    for (const consequence of state.npcDeathConsequences[deceasedId] ?? []) {
      const target = state.actors[consequence.npcId];
      if (!target || target.status !== "alive") continue;
      const relationship = deceasedActor?.relationships[target.id] ?? target.relationships[deceasedId] ?? 0;
      if (consequence.requiredRelationship !== undefined && relationship < consequence.requiredRelationship) continue;
      const chance = basisPoints(consequence.chanceBasisPoints ?? 10_000);
      if (roll("death-consequence:" + deceasedId + ":" + target.id) >= chance) continue;
      target.status = consequence.status;
      target.present = false;
      if (consequence.status === "dead") {
        target.health = 0;
        state.npcStatus[target.id] = "dead";
        queue.push(target.id);
        appendEvent(state, { minute, kind: "npc.killed", actorId: deceasedId, targetId: target.id, summary: consequence.summary });
      } else {
        state.npcStatus[target.id] = "missing";
        appendEvent(state, { minute, kind: "npc.missing", actorId: deceasedId, targetId: target.id, summary: consequence.summary });
      }
      for (const [questId, branch] of Object.entries(consequence.questBranches ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
        state.questBranches[questId] = branch;
        appendEvent(state, { minute, kind: "quest.branch-changed", actorId: deceasedId, targetId: questId,
          summary: "Quest " + questId + " changed to branch " + branch + " after " + deceasedId + "'s death." });
      }
    }
  }
}

function processActorInteractions(state: LivingWorldState, minute: number): void {
  const people = Object.values(state.actors).filter((actor) => actor.kind === "npc" && actor.status === "alive" && actor.present);
  for (const actor of people) {
    const others = people.filter((other) => other.id > actor.id && other.locationId === actor.locationId && (actor.relationships[other.id] ?? 0) > 25);
    const other = others.sort((a, b) => a.id.localeCompare(b.id))[0];
    if (!other) continue;
    const interactionChance = basisPoints(actor.behavior.sociability * 30 + (actor.relationships[other.id] ?? 0) * 18 - actor.needs.fatigue * 10);
    const interactionEvent = { minute, kind: "actor.interacted" as const, actorId: actor.id, targetId: other.id };
    if (hasEvent(state, interactionEvent)
      || decisionRoll(state.worldSeed, actor.id, actor.decisionIndex, minute, "social:" + other.id) >= interactionChance) continue;
    actor.relationships[other.id] = clamp((actor.relationships[other.id] ?? 0) + 1);
    other.relationships[actor.id] = clamp((other.relationships[actor.id] ?? 0) + 1);
    const summary = actor.name + " spent time with " + other.name + ".";
    addMemory(actor, minute, "social", summary, other.id);
    addMemory(other, minute, "social", summary, actor.id);
    appendEvent(state, { minute, kind: "actor.interacted", actorId: actor.id, targetId: other.id, summary });
  }
}

function applyStoryWorldFlags(state: LivingWorldState, flags: readonly string[]): void {
  const boar = state.actors["iron-tusk-boar-king"];
  const lin = state.actors.lin;
  const threat = state.threats["iron-tusk-boar-king"];
  if (flags.includes("boar-king-spotted") && boar && !boar.memories.some((memory) => memory.kind === "first-sighting")) {
    addMemory(boar, state.worldMinute, "first-sighting", "The wanderer found the Iron-Tusk Boar King at the ruined shrine feeding hollow.");
    if (boar.status === "alive") {
      boar.locationId = "shrine";
      boar.present = true;
      boar.targetLocationId = undefined;
      boar.nextDecisionMinute = Math.max(boar.nextDecisionMinute, state.worldMinute + boar.decisionIntervalMinutes);
      if (threat) {
        threat.locationId = "shrine";
        threat.destinationId = undefined;
        threat.nextAdvanceMinute = state.worldMinute + threat.intervalMinutes;
      }
    }
    if (lin?.status === "alive" && !flags.includes("lin-rescued")) {
      lin.locationId = "shrine";
      lin.present = true;
      lin.injurySeverity ??= 25;
      lin.schedule = { morning: "shrine", afternoon: "shrine", evening: "shrine", night: "shrine" };
      appendEvent(state, { minute: state.worldMinute, kind: "actor.moved", actorId: lin.id, targetId: "shrine",
        summary: "Lin Zhaoyu is sheltering beneath the ruined shrine with an injured ankle." });
    }
    appendEvent(state, { minute: state.worldMinute, kind: "actor.moved", actorId: boar.id, targetId: "shrine",
      summary: "The Iron-Tusk Boar King is holding the shrine feeding hollow. It remains a territorial animal, not a summoned enemy." });
  }
  if (flags.includes("lin-treated") && lin && !lin.injuryTreated) {
    lin.injurySeverity = Math.max(5, (lin.injurySeverity ?? 25) - 20);
    lin.injuryTreated = true;
    addMemory(lin, state.worldMinute, "treatment-applied", "The wanderer cleaned and bound Lin's injured ankle.");
  }
  if (flags.includes("lin-rescued") && lin && !lin.memories.some((memory) => memory.kind === "rescued")) {
    addMemory(lin, state.worldMinute, "rescued", "The wanderer brought Lin Zhaoyu out of the ruined shrine.");
    if (lin.status === "alive") {
      lin.locationId = "village";
      lin.present = true;
      lin.injurySeverity = Math.min(lin.injurySeverity ?? 0, 10);
      lin.schedule = { morning: "village", afternoon: "village", evening: "village", night: null };
    }
    if (boar?.status === "alive") boar.targetLocationId = undefined;
    if (threat?.status === "engaged") threat.status = "active";
  }
  const forest = state.locations.forest;
  const regional = [
    { flag: "mine-exploited", kind: "mine-exploitation", summary: "Mining the Qi vein reduced forest food availability and increased the Boar King's hunger and aggression.", apply: () => {
      forest.foodAvailability = clamp(forest.foodAvailability - 18);
      if (boar) { boar.behavior.hungerDrive = clamp(boar.behavior.hungerDrive + 16); boar.behavior.aggression = clamp(boar.behavior.aggression + 12); boar.targetLocationId = "village"; }
      if (threat) threat.destinationId = "village";
    } },
    { flag: "mine-stabilized", kind: "mine-stabilization", summary: "Stabilizing the Qi vein improved forest conditions and reduced pressure from the Boar King.", apply: () => {
      forest.foodAvailability = clamp(forest.foodAvailability + 12);
      if (boar) { boar.behavior.hungerDrive = clamp(boar.behavior.hungerDrive - 14); boar.behavior.aggression = clamp(boar.behavior.aggression - 10); boar.targetLocationId = undefined; }
      if (threat) threat.destinationId = undefined;
    } },
    { flag: "mine-sealed", kind: "mine-sealing", summary: "Sealing the lower mine limited further disturbance and reduced the Boar King's roaming pressure.", apply: () => {
      forest.foodAvailability = clamp(forest.foodAvailability + 3);
      if (boar) { boar.behavior.hungerDrive = clamp(boar.behavior.hungerDrive - 5); boar.behavior.wanderlust = clamp(boar.behavior.wanderlust - 8); boar.targetLocationId = undefined; }
      if (threat) threat.destinationId = undefined;
    } },
  ];
  for (const effect of regional) {
    if (flags.includes(effect.flag) && boar && !boar.memories.some((memory) => memory.kind === effect.kind)) {
      addMemory(boar, state.worldMinute, effect.kind, effect.summary);
      effect.apply();
      appendEvent(state, { minute: state.worldMinute, kind: "actor.interacted", actorId: boar.id, targetId: effect.flag, summary: effect.summary });
    }
  }
}

/** Deterministically catches a persisted world up to a wall-clock timestamp. */
export function advanceLivingWorld(
  current: LivingWorldState,
  nowMs: number,
  rules: Partial<LivingWorldRules> = {},
  context: LivingWorldContext = {},
): LivingWorldState {
  const config = { ...DEFAULT_RULES, ...rules };
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) throw new Error("World timestamp must be a non-negative safe integer.");
  if (!Number.isSafeInteger(current.lastRealTimeMs) || current.lastRealTimeMs < 0) {
    throw new Error("Persisted world timestamp must be a non-negative safe integer.");
  }
  if (![config.realMillisecondsPerCombatTurn, config.gameMinutesPerRealMinute, config.maxCatchUpRealMilliseconds]
    .every((value) => Number.isSafeInteger(value) && value > 0)) {
    throw new Error("Living-world clock rules must be positive safe integers.");
  }
  const next = structuredClone(current);
  next.npcDecisionTraces ??= [];
  applyStoryWorldFlags(next, context.flags ?? []);
  const elapsed = Math.max(0, Math.min(nowMs - current.lastRealTimeMs, config.maxCatchUpRealMilliseconds));
  const targetRealTime = current.lastRealTimeMs + elapsed;
  const previousWorldMinute = next.worldMinute;
  const calendar = advanceCalendarByRealMilliseconds({
    gameMinute: next.worldMinute,
    remainderMilliseconds: next.elapsedRemainderMs ?? 0,
  }, elapsed, config.gameMinutesPerRealMinute);
  next.worldMinute = calendar.gameMinute;
  next.elapsedRemainderMs = calendar.remainderMilliseconds;

  if (next.combat?.active && !next.playerDead) {
    const combat = next.combat;
    const ticks = targetRealTime < combat.nextIdleDamageAtMs ? 0 : Math.floor((targetRealTime - combat.nextIdleDamageAtMs) / config.realMillisecondsPerCombatTurn) + 1;
    for (let tick = 0; tick < ticks && next.playerHealth > 0; tick += 1) {
      const at = combat.nextIdleDamageAtMs + tick * config.realMillisecondsPerCombatTurn;
      const damage = Math.max(1, combat.enemyDamage);
      next.playerHealth = Math.max(0, next.playerHealth - damage);
      appendEvent(next, { minute: previousWorldMinute + Math.floor(((at - current.lastRealTimeMs) / 60_000) * config.gameMinutesPerRealMinute), kind: "combat.idle-damage", actorId: combat.enemyId, targetId: "player", summary: combat.enemyName + " struck while you were inactive. You took " + damage + " damage." });
    }
    combat.nextIdleDamageAtMs += ticks * config.realMillisecondsPerCombatTurn;
    if (next.playerHealth <= 0) next.playerDead = true;
  }

  let interactionMinute: number | null = null;
  while (true) {
    const actor = Object.values(next.actors)
      .filter((candidate) => candidate.status === "alive" && !candidate.engaged && candidate.nextDecisionMinute <= next.worldMinute)
      .sort((a, b) => a.nextDecisionMinute - b.nextDecisionMinute || a.id.localeCompare(b.id))[0];
    if (!actor) break;
    if (interactionMinute !== null && actor.nextDecisionMinute !== interactionMinute) processActorInteractions(next, interactionMinute);
    const decisionMinute: number = Number(actor.nextDecisionMinute);
    interactionMinute = decisionMinute;
    actorDecision(next, actor, decisionMinute, context);
    actor.nextDecisionMinute += actor.decisionIntervalMinutes;
  }
  if (interactionMinute !== null) processActorInteractions(next, interactionMinute);

  const threatPairs = Object.values(next.threats).sort((a, b) => a.id.localeCompare(b.id));
  for (const threat of threatPairs) {
    const actor = next.actors[threat.id];
    if (actor) {
      threat.locationId = actor.locationId;
      if (threat.status === "engaged" && !actor.engaged) actor.engaged = true;
      if (threat.status === "defeated") actor.status = "dead";
      if (threat.status === "escaped" && actor.targetLocationId) actor.targetLocationId = undefined;
    }
    if (threat.status === "active" && threat.destinationId && actor?.locationId === threat.destinationId) {
      // The actual attack is resolved by actorDecision on its next scheduled decision.
    }
  }

  processActorInteractions(next, next.worldMinute);
  next.lastRealTimeMs = targetRealTime;
  return next;
}

export function recordLivingPlayerAction(current: LivingWorldState, nowMs: number): LivingWorldState {
  if (!Number.isFinite(nowMs) || nowMs < current.lastRealTimeMs) throw new Error("Player action timestamp cannot precede the world timestamp.");
  const next = structuredClone(current);
  next.lastRealTimeMs = nowMs;
  if (next.combat?.active) {
    next.combat.lastPlayerActionAtMs = nowMs;
    next.combat.nextIdleDamageAtMs = nowMs + DEFAULT_RULES.realMillisecondsPerCombatTurn;
  }
  return next;
}

export function engageLivingThreat(current: LivingWorldState, threatId: string): LivingWorldState {
  const next = structuredClone(current);
  const threat = next.threats[threatId];
  const actor = next.actors[threatId];
  if (threat?.status === "active") threat.status = "engaged";
  if (actor?.status === "alive") actor.engaged = true;
  return next;
}

export function releaseLivingThreat(current: LivingWorldState, threatId: string): LivingWorldState {
  const next = structuredClone(current);
  const threat = next.threats[threatId];
  const actor = next.actors[threatId];
  if (threat?.status === "engaged") {
    threat.status = "active";
    threat.nextAdvanceMinute = next.worldMinute + Math.max(1, threat.intervalMinutes);
  }
  if (actor?.status === "alive") {
    actor.engaged = false;
    actor.nextDecisionMinute = next.worldMinute + actor.decisionIntervalMinutes;
  }
  return next;
}

export function defeatLivingThreat(current: LivingWorldState, threatId: string, nowMs: number): LivingWorldState {
  const next = structuredClone(current);
  const threat = next.threats[threatId];
  const actor = next.actors[threatId];
  if (!threat || threat.status === "defeated") return catchUpLivingWorld(current, nowMs);
  const preventedSettlementAttack = threat.status === "active" || threat.status === "engaged";
  threat.status = "defeated";
  if (actor) {
    actor.status = "dead";
    actor.health = 0;
    actor.engaged = false;
    actor.present = false;
  }
  const advanced = catchUpLivingWorld(next, nowMs);
  if (preventedSettlementAttack && threat.questId && threat.successBranch) {
    advanced.questBranches[threat.questId] = threat.successBranch;
    appendEvent(advanced, { minute: advanced.worldMinute, kind: "quest.branch-changed", actorId: threatId, targetId: threat.questId,
      summary: "Quest " + threat.questId + " advanced to branch " + threat.successBranch + " because " + threat.name + " was defeated." });
  }
  return advanced;
}

export function returnMissingNpc(current: LivingWorldState, npcId: string, displayName: string, questId: string, branch: string, nowMs: number): LivingWorldState {
  const next = catchUpLivingWorld(current, nowMs);
  if (next.npcStatus[npcId] !== "missing") return next;
  next.npcStatus[npcId] = "alive";
  const actor = next.actors[npcId];
  if (actor?.status === "dead") {
    next.npcStatus[npcId] = "dead";
    return next;
  }
  if (actor) {
    actor.status = "alive";
    actor.present = true;
    actor.health = Math.max(1, actor.health);
    actor.locationId = actor.homeLocationId;
    addMemory(actor, next.worldMinute, "returned", "Returned after a period away.");
  }
  appendEvent(next, { minute: next.worldMinute, kind: "npc.returned", actorId: npcId, targetId: npcId,
    summary: displayName + " returned after the search for Lin Zhaoyu." });
  next.questBranches[questId] = branch;
  appendEvent(next, { minute: next.worldMinute, kind: "quest.branch-changed", actorId: npcId, targetId: questId,
    summary: "Quest " + questId + " changed to branch " + branch + " after " + displayName + " returned." });
  return next;
}

export function createLivingActorSeeds(
  npcs: readonly LivingActorSeed[],
  otherEntities: readonly LivingActorSeed[],
): LivingActorSeed[] {
  return [...npcs, ...otherEntities];
}

/** Processes all bounded catch-up batches before gameplay resumes. */
export function catchUpLivingWorld(
  current: LivingWorldState,
  nowMs: number,
  rules: Partial<LivingWorldRules> = {},
  context: LivingWorldContext = {},
): LivingWorldState {
  let next = current;
  while (next.lastRealTimeMs < nowMs) {
    const advanced = advanceLivingWorld(next, nowMs, rules, context);
    if (advanced.lastRealTimeMs <= next.lastRealTimeMs) break;
    next = advanced;
  }
  return next;
}

export function restoreLivingWorldState(raw: unknown, actorSeeds: readonly LivingActorSeed[] = []): LivingWorldState {
  const fallback = createInitialLivingWorldState(0, actorSeeds);
  if (!raw || typeof raw !== "object") return fallback;
  const value = raw as Partial<LivingWorldState> & { threats?: Record<string, Partial<LivingThreat> & { id?: string; name?: string }> };
  if (!Number.isSafeInteger(value.lastRealTimeMs) || !Number.isSafeInteger(value.worldMinute)
    || !Number.isSafeInteger(value.playerHealth) || typeof value.playerDead !== "boolean"
    || !value.npcStatus || typeof value.npcStatus !== "object"
    || !value.questBranches || typeof value.questBranches !== "object"
    || !Array.isArray(value.attackedSettlements) || !Array.isArray(value.events)) return fallback;

  const actors = { ...fallback.actors };
  if (value.actors && typeof value.actors === "object") {
    for (const [id, rawActor] of Object.entries(value.actors)) {
      if (!rawActor || typeof rawActor !== "object") continue;
      const seed = fallback.actors[id];
      const merged = { ...seed, ...rawActor } as LivingActor;
      if (!merged.id || !merged.name || !merged.locationId || !merged.homeLocationId
        || !["npc", "monster", "wildlife", "faction-agent"].includes(merged.kind)
        || !["alive", "dead", "missing"].includes(merged.status)
        || !Number.isSafeInteger(merged.nextDecisionMinute) || !Number.isSafeInteger(merged.decisionIndex)
        || !Number.isSafeInteger(merged.health) || !Number.isSafeInteger(merged.maxHealth)
        || !Number.isSafeInteger(merged.decisionIntervalMinutes)) continue;
      merged.behavior = { ...defaultBehavior(merged.kind), ...(rawActor as LivingActor).behavior };
      const rawNeeds = (rawActor as Partial<LivingActor>).needs;
      merged.needs = {
        hunger: Number.isFinite(rawNeeds?.hunger) ? clamp(rawNeeds!.hunger) : 18,
        fatigue: Number.isFinite(rawNeeds?.fatigue) ? clamp(rawNeeds!.fatigue) : 8,
        fear: Number.isFinite(rawNeeds?.fear) ? clamp(rawNeeds!.fear) : 0,
      };
      merged.relationships = { ...(merged.relationships ?? {}) };
      merged.memories = Array.isArray(merged.memories) ? merged.memories.slice(-20) : [];
      actors[id] = merged;
    }
  }
  const persistedActors = value.actors && typeof value.actors === "object"
    ? value.actors as Record<string, LivingActor>
    : {};
  for (const [id, actor] of Object.entries(actors)) {
    if (persistedActors[id]) continue;
    const legacyStatus = value.npcStatus[id];
    if (actor.kind === "npc" && (legacyStatus === "dead" || legacyStatus === "missing")) {
      actor.status = legacyStatus;
      actor.present = false;
      if (legacyStatus === "dead") actor.health = 0;
    }
  }
  const threats: Record<string, LivingThreat> = {};
  for (const [id, rawThreat] of Object.entries(value.threats ?? fallback.threats)) {
    const threat = migrateThreat({ ...rawThreat, id: rawThreat.id ?? id }, actors[id]);
    if (threat) {
      threats[id] = threat;
      const actor = actors[id];
      if (actor && !persistedActors[id]) {
        actor.locationId = threat.locationId;
        actor.nextDecisionMinute = threat.nextAdvanceMinute;
        actor.decisionIntervalMinutes = threat.intervalMinutes;
        actor.engaged = threat.status === "engaged";
        if (threat.status === "defeated") {
          actor.status = "dead";
          actor.present = false;
          actor.health = 0;
          actor.targetLocationId = undefined;
        } else if (threat.status === "escaped") actor.targetLocationId = undefined;
        else actor.targetLocationId = threat.destinationId;
      }
    }
  }
  const locations = { ...fallback.locations };
  if (value.locations && typeof value.locations === "object") {
    for (const [id, rawLocation] of Object.entries(value.locations)) {
      if (!rawLocation || typeof rawLocation !== "object") continue;
      const candidate = rawLocation as LivingLocation;
      if (typeof candidate.id !== "string" || !Array.isArray(candidate.links)) continue;
      locations[id] = { ...locationOf(fallback, id), ...candidate, links: candidate.links.filter((link): link is string => typeof link === "string") };
    }
  }
  const npcStatus = { ...fallback.npcStatus, ...value.npcStatus };
  for (const actor of Object.values(actors)) {
    if (actor.kind === "npc") npcStatus[actor.id] = actor.status === "dead" ? "dead" : actor.status === "missing" ? "missing" : "alive";
  }
  return {
    ...fallback,
    ...value,
    elapsedRemainderMs: Number.isSafeInteger(value.elapsedRemainderMs) ? Math.max(0, Math.min(59_999, value.elapsedRemainderMs!)) : 0,
    worldSeed: Number.isSafeInteger(value.worldSeed) ? Number(value.worldSeed) : fallback.worldSeed,
    combat: value.combat && typeof value.combat === "object" ? value.combat : null,
    actors,
    threats,
    locations,
    npcStatus,
    npcDeathConsequences: value.npcDeathConsequences && typeof value.npcDeathConsequences === "object"
      ? value.npcDeathConsequences
      : fallback.npcDeathConsequences,
    questBranches: { ...value.questBranches },
    attackedSettlements: [...new Set(value.attackedSettlements.filter((id): id is string => typeof id === "string"))],
    events: value.events.filter((event): event is LivingWorldEvent => !!event && typeof event === "object"
      && typeof event.id === "string" && typeof event.kind === "string" && Number.isSafeInteger(event.minute)).slice(-MAX_LIVING_WORLD_EVENTS),
    npcDecisionTraces: Array.isArray(value.npcDecisionTraces)
      ? value.npcDecisionTraces.filter(isNpcPolicyTrace).slice(-MAX_NPC_POLICY_TRACES)
      : [],
  };
}
