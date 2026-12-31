import { deterministicInt } from "./simulation";
import type { WorldAction, WorldNpcState } from "./types";

export const MAX_NPC_GOAL_ROUTE_HOPS = 4;
export const MAX_NPC_GOAL_ACTION_PROGRESS = 3;

export type NpcPlanningContext = {
  availableResourceCount: number;
  nearbyNpcCount: number;
  connectedLocationCount: number;
  goalTargetConnected: boolean;
  goalLocationReached: boolean;
  /** Carried and locally purchasable food units available this tick. */
  availableFoodCount?: number;
  currentLocationId?: string;
  goalRoute?: string[] | null;
};

export type NpcGoalPlanStep =
  | { type: "travel"; targetLocationId: string }
  | { type: "goal-action"; action: Exclude<WorldAction, "travel">; locationId: string }
  | { type: "arrive"; locationId: string };

export type NpcGoalPlan = {
  targetLocationId: string;
  route: string[];
  remainingTravelSteps: number;
  steps: NpcGoalPlanStep[];
};

export type ScoredNpcAction = {
  action: WorldAction;
  score: number;
  reasons: string[];
};

export type NpcActionPlan = {
  action: WorldAction;
  source: "schedule" | "goal-plan" | "utility";
  candidates: ScoredNpcAction[];
  goalPlan?: NpcGoalPlan;
  destinationId?: string;
};

/**
 * Find the deterministic shortest path to a goal without planning more than
 * four travel actions ahead. Neighbours are sorted so equal-length paths are
 * stable across machines and database row order.
 */
export function findBoundedGoalRoute(
  currentLocationId: string,
  targetLocationId: string,
  connectionsByLocation: Readonly<Record<string, readonly string[]>>,
  maxHops = MAX_NPC_GOAL_ROUTE_HOPS,
): string[] | null {
  if (!currentLocationId.trim() || !targetLocationId.trim()) {
    throw new RangeError("NPC goal route locations must be non-empty.");
  }
  if (!Number.isSafeInteger(maxHops) || maxHops < 1 || maxHops > MAX_NPC_GOAL_ROUTE_HOPS) {
    throw new RangeError("NPC goal route depth must be between 1 and " + MAX_NPC_GOAL_ROUTE_HOPS + ".");
  }
  if (currentLocationId === targetLocationId) return [currentLocationId];
  if (!(currentLocationId in connectionsByLocation) || !(targetLocationId in connectionsByLocation)) {
    return null;
  }

  const visited = new Set([currentLocationId]);
  const queue: Array<{ locationId: string; route: string[] }> = [
    { locationId: currentLocationId, route: [currentLocationId] },
  ];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];
    if (!current || current.route.length - 1 >= maxHops) continue;
    const neighbours = [...new Set(connectionsByLocation[current.locationId] ?? [])]
      .filter((locationId) => locationId in connectionsByLocation)
      .sort((left, right) => left.localeCompare(right));

    for (const neighbour of neighbours) {
      if (visited.has(neighbour)) continue;
      const route = [...current.route, neighbour];
      if (neighbour === targetLocationId) return route;
      visited.add(neighbour);
      queue.push({ locationId: neighbour, route });
    }
  }

  return null;
}

function usableGoalRoute(
  state: WorldNpcState,
  context: NpcPlanningContext,
): string[] | null {
  const route = context.goalRoute;
  if (state.goal.progress >= MAX_NPC_GOAL_ACTION_PROGRESS) return null;
  if (
    !route
    || route.length < 2
    || route.length > MAX_NPC_GOAL_ROUTE_HOPS + 1
    || !context.currentLocationId
    || route[0] !== context.currentLocationId
    || route[route.length - 1] !== state.goal.targetLocationId
    || new Set(route).size !== route.length
  ) {
    return null;
  }
  return route;
}

function buildNpcGoalPlan(state: WorldNpcState, route: string[]): NpcGoalPlan {
  const targetLocationId = route[route.length - 1] as string;
  const travelSteps: NpcGoalPlanStep[] = route.slice(1).map((locationId) => ({
    type: "travel",
    targetLocationId: locationId,
  }));
  const finalStep: NpcGoalPlanStep = state.goal.kind === "travel"
    ? { type: "arrive", locationId: targetLocationId }
    : { type: "goal-action", action: state.goal.kind, locationId: targetLocationId };

  return {
    targetLocationId,
    route,
    remainingTravelSteps: route.length - 1,
    steps: [...travelSteps, finalStep],
  };
}

const GOAL_ALIGNMENT_BONUS = 28;
const ACTION_ORDER: readonly WorldAction[] = [
  "rest",
  "eat",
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
  goalRoute: string[] | null,
): number {
  if (state.goal.progress >= MAX_NPC_GOAL_ACTION_PROGRESS) return 0;
  if (state.goal.kind !== action) return 0;
  if (action === "travel" && ((!context.goalTargetConnected && !goalRoute) || context.goalLocationReached)) return 0;
  if (action !== "travel" && state.goal.targetLocationId && !context.goalLocationReached) return 0;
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
  const goalRoute = usableGoalRoute(state, context);
  const candidates: ScoredNpcAction[] = [];

  const add = (action: WorldAction, rawScore: number, reasons: string[]): void => {
    const alignment = goalBonus(state, context, action, goalRoute);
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

  if ((context.availableFoodCount ?? 0) > 0 && state.needs.hunger >= 40) {
    const foodReasons = ["food-available", "hunger-relief"];
    if (state.needs.hunger >= 75) foodReasons.push("urgent-hunger");
    add(
      "eat",
      8 + state.needs.hunger * 1.05 + (state.needs.hunger >= 75 ? 18 : 0),
      foodReasons,
    );
  }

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

  if (context.availableResourceCount > 0 && !(state.goal.kind === "gather" && state.goal.progress >= MAX_NPC_GOAL_ACTION_PROGRESS)) {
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
    const routeBonus = goalRoute
      ? Math.max(28, 40 - Math.max(0, goalRoute.length - 2) * 4)
      : context.goalTargetConnected ? 18 : 0;
    if (goalRoute) travelReasons.push("bounded-multi-step-goal-route");
    if (fatigueCost > 0) travelReasons.push("fatigue-cost");
    add(
      "travel",
      4
        + state.personality.ambition * 0.12
        + state.personality.diligence * 0.08
        + routeBonus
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
  const action = best[tieIndex]?.action ?? candidates[0].action;
  const goalRoute = usableGoalRoute(state, context);
  if (action === "travel" && goalRoute) {
    const goalPlan = buildNpcGoalPlan(state, goalRoute);
    return {
      action,
      source: "goal-plan",
      candidates,
      goalPlan,
      destinationId: goalRoute[1],
    };
  }
  return { action, source: "utility", candidates };
}
