import { deterministicInt } from "./simulation";
import type { WorldAction, WorldNpcState } from "./types";

export type NpcPlanningContext = {
  availableResourceCount: number;
  nearbyNpcCount: number;
  connectedLocationCount: number;
  goalTargetConnected: boolean;
  goalLocationReached: boolean;
};

export type ScoredNpcAction = {
  action: WorldAction;
  score: number;
  reasons: string[];
};

export type NpcActionPlan = {
  action: WorldAction;
  source: "schedule" | "utility";
  candidates: ScoredNpcAction[];
};

const GOAL_ALIGNMENT_BONUS = 28;
const ACTION_ORDER: readonly WorldAction[] = [
  "rest",
  "work",
  "gather",
  "train",
  "travel",
  "socialize",
];

function goalBonus(
  state: WorldNpcState,
  context: NpcPlanningContext,
  action: WorldAction,
): number {
  if (state.goal.kind !== action) return 0;
  if (action === "travel" && (!context.goalTargetConnected || context.goalLocationReached)) return 0;
  return GOAL_ALIGNMENT_BONUS;
}

function roundScore(score: number): number {
  return Math.round(score * 100) / 100;
}

/**
 * Score only actions that are currently possible. Utility is deliberately
 * transparent: needs, personality, skills, local opportunities and the
 * persistent goal are the only inputs.
 */
export function scoreNpcActions(
  state: WorldNpcState,
  context: NpcPlanningContext,
): ScoredNpcAction[] {
  const fatigueCost = Math.max(0, state.needs.fatigue - 60);
  const candidates: ScoredNpcAction[] = [];

  const add = (action: WorldAction, rawScore: number, reasons: string[]): void => {
    const alignment = goalBonus(state, context, action);
    if (alignment > 0) reasons.push("persistent-goal-alignment");
    candidates.push({
      action,
      score: roundScore(rawScore + alignment),
      reasons,
    });
  };

  const restReasons = ["fatigue-recovery", "qi-recovery"];
  add(
    "rest",
    6 + state.needs.fatigue * 0.62 + (100 - state.needs.qi) * 0.18,
    restReasons,
  );

  const workReasons = ["diligence", "wealth-pressure", "profession-practice"];
  if (state.needs.wealth <= 35) workReasons.push("low-wealth");
  if (fatigueCost > 0) workReasons.push("fatigue-cost");
  add(
    "work",
    8
      + state.personality.diligence * 0.18
      + (100 - state.needs.wealth) * 0.28
      + state.skills.profession * 0.04
      - fatigueCost * 0.72,
    workReasons,
  );

  if (context.availableResourceCount > 0) {
    const gatherReasons = ["local-resource-availability", "diligence"];
    if (fatigueCost > 0) gatherReasons.push("fatigue-cost");
    add(
      "gather",
      8
        + state.personality.diligence * 0.18
        + (100 - state.needs.wealth) * 0.1
        + (100 - state.needs.fatigue) * 0.06
        + Math.min(context.availableResourceCount, 5) * 3
        - fatigueCost * 0.72,
      gatherReasons,
    );
  }

  const trainingReasons = ["ambition", "martial-mastery-opportunity", "qi-reserve"];
  if (fatigueCost > 0) trainingReasons.push("fatigue-cost");
  if (state.needs.qi < 20) trainingReasons.push("low-qi-cost");
  add(
    "train",
    8
      + state.personality.ambition * 0.18
      + (100 - state.skills.martial) * 0.2
      + state.needs.qi * 0.08
      - fatigueCost * 0.95
      - Math.max(0, 20 - state.needs.qi) * 0.8,
    trainingReasons,
  );

  if (context.connectedLocationCount > 0 && !context.goalLocationReached) {
    const travelReasons = ["connected-route-available", "ambition"];
    if (context.goalTargetConnected) travelReasons.push("goal-destination-connected");
    if (fatigueCost > 0) travelReasons.push("fatigue-cost");
    add(
      "travel",
      4
        + state.personality.ambition * 0.12
        + state.personality.diligence * 0.08
        + (context.goalTargetConnected ? 18 : 0)
        - fatigueCost * 0.55,
      travelReasons,
    );
  }

  if (context.nearbyNpcCount > 0) {
    const socialReasons = ["nearby-social-opportunity", "sociability"];
    if (fatigueCost > 0) socialReasons.push("fatigue-cost");
    add(
      "socialize",
      5
        + state.personality.sociability * 0.28
        + Math.min(context.nearbyNpcCount, 3) * 8
        - fatigueCost * 0.15,
      socialReasons,
    );
  }

  const order = new Map(ACTION_ORDER.map((action, index) => [action, index]));
  return candidates.sort((left, right) =>
    right.score - left.score
    || (order.get(left.action) ?? 0) - (order.get(right.action) ?? 0),
  );
}

/**
 * M4 utility planner. Existing daily schedule entries remain commitments and
 * are honored exactly as before. Only unscheduled hours use utility scoring.
 * The seeded tie-break makes equally-scored choices reproducible per NPC/tick.
 */
export function planNpcAction(
  state: WorldNpcState,
  clockHour: number,
  context: NpcPlanningContext,
  worldSeed: string,
  npcId: string,
): NpcActionPlan {
  const scheduled = state.schedule.find((entry) => entry.hour === clockHour % 24);
  if (scheduled) {
    return { action: scheduled.action, source: "schedule", candidates: [] };
  }

  const candidates = scoreNpcActions(state, context);
  const bestScore = candidates[0]?.score;
  if (bestScore === undefined) {
    return { action: "rest", source: "utility", candidates: [] };
  }

  const best = candidates.filter((candidate) => candidate.score === bestScore);
  const tieIndex = deterministicInt(
    worldSeed,
    "npc-planner-v1:" + npcId + ":" + clockHour,
    0,
    best.length - 1,
  );
  return {
    action: best[tieIndex]?.action ?? candidates[0].action,
    source: "utility",
    candidates,
  };
}
