/**
 * ML-01 policy boundary.
 *
 * Policies rank legal actions; they never mutate simulation state or author action effects.
 * This deterministic utility policy is both the production-safe fallback and the reference
 * implementation for future imitation-trained / ONNX-backed scorers.
 */

export const NPC_POLICY_VERSION = "utility-v1";

export type NpcPolicyActionKind =
  | "rest"
  | "forage"
  | "socialize"
  | "work"
  | "travel"
  | "attack"
  | "avoid"
  | "observe";

export type NpcPolicyObservation = {
  actorId: string;
  decisionIndex: number;
  worldMinute: number;
  role: string;
  traits: Readonly<Record<string, number>>;
  needs: Readonly<{ hunger: number; fatigue: number; fear: number }>;
  behavior: Readonly<{
    aggression: number;
    caution: number;
    curiosity: number;
    sociability: number;
    territoriality: number;
    fearfulness: number;
    hungerDrive: number;
    wanderlust: number;
  }>;
  /** Only facts actually known by this actor. Never pass the omniscient world state here. */
  knownFactIds: readonly string[];
  /** Explicit actor goals; absence of a goal is not inferred from quest state. */
  goalIds: readonly string[];
};

export type NpcPolicyCandidate = {
  id: string;
  kind: NpcPolicyActionKind;
  targetId?: string;
  /** Normalized, deterministic features derived from legal-action validation. */
  features: Readonly<{
    hungerRelief?: number;
    fatigueRelief?: number;
    fearReduction?: number;
    socialValue?: number;
    goalProgress?: number;
    danger?: number;
    travelCost?: number;
    opportunity?: number;
  }>;
};

export type NpcPolicyScore = {
  actionId: string;
  score: number;
  reasons: string[];
};

export type NpcPolicyDecision = {
  policyVersion: string;
  selectedActionId: string;
  ranking: NpcPolicyScore[];
  fallbackUsed: boolean;
};

export type NpcPolicyScorer = {
  version: string;
  scoreActions(
    observation: NpcPolicyObservation,
    candidates: readonly NpcPolicyCandidate[],
  ): Readonly<Record<string, number>>;
};

function clamp(value: number, low = 0, high = 100): number {
  return Math.max(low, Math.min(high, value));
}

function validateObservation(observation: NpcPolicyObservation): void {
  if (!observation.actorId.trim()) throw new Error("NPC policy observation requires an actor ID.");
  if (!Number.isSafeInteger(observation.decisionIndex) || observation.decisionIndex < 0) throw new Error("NPC policy decision index must be a non-negative integer.");
  if (!Number.isSafeInteger(observation.worldMinute) || observation.worldMinute < 0) throw new Error("NPC policy world minute must be a non-negative integer.");
  for (const [key, value] of Object.entries(observation.needs)) {
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error("NPC policy need " + key + " must be between 0 and 100.");
  }
  for (const [key, value] of Object.entries(observation.behavior)) {
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error("NPC policy behavior " + key + " must be between 0 and 100.");
  }
  for (const [key, value] of Object.entries(observation.traits)) {
    if (!key.trim() || !Number.isFinite(value) || value < 0 || value > 100) throw new Error("NPC policy traits must have named values between 0 and 100.");
  }
}

function validateCandidates(candidates: readonly NpcPolicyCandidate[]): void {
  if (!candidates.length) throw new Error("NPC policy requires at least one legal candidate action.");
  const ids = new Set<string>();
  for (const candidate of candidates) {
    if (!candidate.id.trim() || ids.has(candidate.id)) throw new Error("NPC policy candidate IDs must be non-empty and unique.");
    ids.add(candidate.id);
    for (const [key, value] of Object.entries(candidate.features)) {
      if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error("NPC policy feature " + key + " must be normalized between 0 and 100.");
    }
  }
}

function trait(observation: NpcPolicyObservation, key: string): number {
  return clamp(observation.traits[key] ?? 0);
}

/** Human-readable, deterministic baseline; feature values are supplied by legal-action generation. */
export const utilityNpcPolicy: NpcPolicyScorer = {
  version: NPC_POLICY_VERSION,
  scoreActions(observation, candidates) {
    const { needs, behavior } = observation;
    const score: Record<string, number> = {};
    for (const action of candidates) {
      const f = action.features;
      const goal = f.goalProgress ?? 0;
      const dangerPenalty = (f.danger ?? 0) * (0.25 + behavior.caution / 100 * 0.55 + needs.fear / 100 * 0.35);
      const travelPenalty = (f.travelCost ?? 0) * (0.2 + needs.fatigue / 100 * 0.55);
      let value = goal * (0.25 + trait(observation, "ambitious") / 100 * 0.35);
      value += (f.opportunity ?? 0) * (0.15 + behavior.curiosity / 100 * 0.3);

      switch (action.kind) {
        case "rest":
          value += (f.fatigueRelief ?? 0) * (0.35 + needs.fatigue / 100 * 0.9);
          value += (f.fearReduction ?? 0) * (0.1 + needs.fear / 100 * 0.45);
          break;
        case "forage":
          value += (f.hungerRelief ?? 0) * (0.3 + needs.hunger / 100 * (0.45 + behavior.hungerDrive / 100 * 0.5));
          break;
        case "socialize":
          value += (f.socialValue ?? 0) * (0.2 + behavior.sociability / 100 * 0.5 + trait(observation, "compassionate") / 100 * 0.15);
          break;
        case "work":
          value += goal * (0.2 + behavior.territoriality / 100 * 0.1);
          break;
        case "travel":
          value += behavior.wanderlust * 0.12 + behavior.curiosity * 0.1;
          break;
        case "attack":
          value += behavior.aggression * 0.18 + behavior.hungerDrive * needs.hunger / 100 * 0.22;
          value -= behavior.caution * 0.18 + behavior.fearfulness * needs.fear / 100 * 0.3;
          break;
        case "avoid":
          value += behavior.caution * 0.12 + behavior.fearfulness * needs.fear / 100 * 0.35;
          value += (f.fearReduction ?? 0) * 0.25;
          break;
        case "observe":
          value += behavior.curiosity * 0.2 + (f.opportunity ?? 0) * 0.25;
          break;
      }
      score[action.id] = Number((value - dangerPenalty - travelPenalty).toFixed(6));
    }
    return score;
  },
};

function fallbackScores(
  observation: NpcPolicyObservation,
  candidates: readonly NpcPolicyCandidate[],
): Readonly<Record<string, number>> {
  return utilityNpcPolicy.scoreActions(observation, candidates);
}

/**
 * Rank only caller-supplied legal actions. Any malformed or incomplete external model
 * response is rejected wholesale and replaced with the deterministic utility policy.
 */
export function rankNpcPolicyActions(
  observation: NpcPolicyObservation,
  candidates: readonly NpcPolicyCandidate[],
  scorer: NpcPolicyScorer = utilityNpcPolicy,
): NpcPolicyDecision {
  validateObservation(observation);
  validateCandidates(candidates);
  const fallback = fallbackScores(observation, candidates);
  let scores = fallback;
  let fallbackUsed = scorer.version === utilityNpcPolicy.version;
  if (!fallbackUsed) {
    try {
      const proposed = scorer.scoreActions(observation, candidates);
      const candidateIds = new Set(candidates.map((candidate) => candidate.id));
      const entries = Object.entries(proposed);
      const valid = entries.length === candidates.length
        && entries.every(([id, value]) => candidateIds.has(id) && Number.isFinite(value));
      if (valid) {
        scores = proposed;
      } else {
        fallbackUsed = true;
      }
    } catch {
      fallbackUsed = true;
    }
  }

  const ranking = candidates.map((candidate) => {
    const score = scores[candidate.id];
    const reasons = [
      candidate.features.goalProgress ? "goal progress" : "",
      candidate.features.hungerRelief ? "hunger relief" : "",
      candidate.features.fatigueRelief ? "fatigue recovery" : "",
      candidate.features.socialValue ? "social opportunity" : "",
      candidate.features.danger ? "risk considered" : "",
    ].filter(Boolean);
    return { actionId: candidate.id, score: Number(score.toFixed(6)), reasons };
  }).sort((a, b) => b.score - a.score || a.actionId.localeCompare(b.actionId));

  return {
    policyVersion: fallbackUsed ? utilityNpcPolicy.version : scorer.version,
    selectedActionId: ranking[0].actionId,
    ranking,
    fallbackUsed,
  };
}


/** Persistable decision provenance. It contains only the actor-local policy input and legal options. */
export type NpcPolicyTrace = {
  actorId: string;
  decisionIndex: number;
  worldMinute: number;
  policyVersion: string;
  observationFingerprint: string;
  knownFactIds: string[];
  goalIds: string[];
  candidateActionIds: string[];
  ranking: NpcPolicyScore[];
  selectedActionId: string;
  fallbackUsed: boolean;
};

/** Stable across object insertion order and fact/goal ordering; changes when policy input changes. */
export function fingerprintNpcPolicyObservation(observation: NpcPolicyObservation): string {
  validateObservation(observation);
  const canonical = JSON.stringify({
    actorId: observation.actorId,
    decisionIndex: observation.decisionIndex,
    worldMinute: observation.worldMinute,
    role: observation.role,
    traits: Object.fromEntries(Object.entries(observation.traits).sort(([a], [b]) => a.localeCompare(b))),
    needs: {
      hunger: observation.needs.hunger,
      fatigue: observation.needs.fatigue,
      fear: observation.needs.fear,
    },
    behavior: {
      aggression: observation.behavior.aggression,
      caution: observation.behavior.caution,
      curiosity: observation.behavior.curiosity,
      sociability: observation.behavior.sociability,
      territoriality: observation.behavior.territoriality,
      fearfulness: observation.behavior.fearfulness,
      hungerDrive: observation.behavior.hungerDrive,
      wanderlust: observation.behavior.wanderlust,
    },
    knownFactIds: [...observation.knownFactIds].sort(),
    goalIds: [...observation.goalIds].sort(),
  });
  let hash = 2_166_136_261;
  for (let index = 0; index < canonical.length; index += 1) {
    hash ^= canonical.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return "fnv1a32-" + (hash >>> 0).toString(16).padStart(8, "0");
}
