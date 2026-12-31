import { describe, expect, it } from "vitest";
import {
  findBoundedGoalRoute,
  planNpcAction,
  scoreNpcActions,
  type NpcPlanningContext,
} from "@/game/world/planner";
import { WorldNpcStateSchema, type WorldNpcState } from "@/game/world/types";

type Profile = {
  id: string;
  personality: Partial<WorldNpcState["personality"]>;
  needs: Partial<WorldNpcState["needs"]>;
  skills: Partial<WorldNpcState["skills"]>;
  goal: Partial<WorldNpcState["goal"]>;
  availableResourceCount: number;
  nearbyNpcCount: number;
  connectedLocationCount: number;
};

const baseState = WorldNpcStateSchema.parse({
  schemaVersion: 1,
  personality: { courage: 50, diligence: 50, sociability: 50, ambition: 50 },
  needs: { fatigue: 10, hunger: 10, qi: 80, wealth: 50 },
  goal: {
    kind: "gather",
    description: "Collect useful local materials",
    targetLocationId: null,
    progress: 0,
  },
  schedule: [],
  inventory: {},
  skills: { profession: 30, martial: 30 },
  factionId: null,
});

const heldOutProfiles: Profile[] = [
  {
    id: "recovering-ascetic",
    personality: { diligence: 15, ambition: 25, sociability: 10 },
    needs: { fatigue: 96, hunger: 20, qi: 12, wealth: 70 },
    skills: { profession: 10, martial: 65 },
    goal: { kind: "train", targetLocationId: null },
    availableResourceCount: 0,
    nearbyNpcCount: 0,
    connectedLocationCount: 1,
  },
  {
    id: "impoverished-herbalist",
    personality: { diligence: 92, ambition: 25, sociability: 35 },
    needs: { fatigue: 15, hunger: 45, qi: 75, wealth: 8 },
    skills: { profession: 72, martial: 10 },
    goal: { kind: "gather", targetLocationId: null },
    availableResourceCount: 5,
    nearbyNpcCount: 0,
    connectedLocationCount: 1,
  },
  {
    id: "ambitious-disciple",
    personality: { diligence: 55, ambition: 98, sociability: 15 },
    needs: { fatigue: 8, hunger: 15, qi: 95, wealth: 85 },
    skills: { profession: 12, martial: 4 },
    goal: { kind: "train", targetLocationId: null },
    availableResourceCount: 0,
    nearbyNpcCount: 0,
    connectedLocationCount: 1,
  },
  {
    id: "village-mediator",
    personality: { diligence: 35, ambition: 20, sociability: 100 },
    needs: { fatigue: 12, hunger: 20, qi: 85, wealth: 75 },
    skills: { profession: 30, martial: 20 },
    goal: { kind: "socialize", targetLocationId: null },
    availableResourceCount: 0,
    nearbyNpcCount: 3,
    connectedLocationCount: 0,
  },
  {
    id: "diligent-craftsman",
    personality: { diligence: 100, ambition: 30, sociability: 20 },
    needs: { fatigue: 18, hunger: 25, qi: 70, wealth: 35 },
    skills: { profession: 90, martial: 5 },
    goal: { kind: "work", targetLocationId: null },
    availableResourceCount: 1,
    nearbyNpcCount: 0,
    connectedLocationCount: 0,
  },
  {
    id: "wealthy-wanderer",
    personality: { diligence: 20, ambition: 88, sociability: 40 },
    needs: { fatigue: 5, hunger: 10, qi: 90, wealth: 95 },
    skills: { profession: 15, martial: 80 },
    goal: { kind: "travel", targetLocationId: "loc-remote" },
    availableResourceCount: 0,
    nearbyNpcCount: 0,
    connectedLocationCount: 1,
  },
  {
    id: "socially-isolated-guard",
    personality: { diligence: 65, ambition: 45, sociability: 5 },
    needs: { fatigue: 38, hunger: 35, qi: 50, wealth: 40 },
    skills: { profession: 20, martial: 95 },
    goal: { kind: "rest", targetLocationId: null },
    availableResourceCount: 0,
    nearbyNpcCount: 0,
    connectedLocationCount: 1,
  },
  {
    id: "balanced-traveler",
    personality: { diligence: 55, ambition: 65, sociability: 55 },
    needs: { fatigue: 25, hunger: 25, qi: 65, wealth: 55 },
    skills: { profession: 45, martial: 45 },
    goal: { kind: "gather", targetLocationId: "loc-destination" },
    availableResourceCount: 2,
    nearbyNpcCount: 1,
    connectedLocationCount: 2,
  },
];

function makeState(profile: Profile, fatigueOffset: number): WorldNpcState {
  return WorldNpcStateSchema.parse({
    ...baseState,
    personality: { ...baseState.personality, ...profile.personality },
    needs: {
      ...baseState.needs,
      ...profile.needs,
      fatigue: Math.max(0, Math.min(100, (profile.needs.fatigue ?? 10) + fatigueOffset)),
    },
    skills: { ...baseState.skills, ...profile.skills },
    goal: { ...baseState.goal, ...profile.goal },
    schedule: [],
  });
}

const routeGraph: Readonly<Record<string, readonly string[]>> = {
  "loc-start": ["loc-bamboo", "loc-river"],
  "loc-bamboo": ["loc-start", "loc-market"],
  "loc-river": ["loc-start", "loc-market"],
  "loc-market": ["loc-bamboo", "loc-river", "loc-mountain"],
  "loc-mountain": ["loc-market", "loc-destination"],
  "loc-destination": ["loc-mountain"],
};

function makeContext(profile: Profile): NpcPlanningContext {
  const target = profile.goal.targetLocationId ?? null;
  const route = target
    ? findBoundedGoalRoute("loc-start", target, routeGraph)
    : null;
  return {
    availableResourceCount: profile.availableResourceCount,
    nearbyNpcCount: profile.nearbyNpcCount,
    connectedLocationCount: profile.connectedLocationCount,
    goalTargetConnected: route !== null && route.length === 2,
    goalLocationReached: target === "loc-start",
    currentLocationId: "loc-start",
    goalRoute: route,
  };
}

describe("M4 held-out NPC planner evaluation", () => {
  it("keeps decisions deterministic across unseen profiles, seeds, and fatigue variation", () => {
    const observedActions = new Set<string>();
    const actionCounts = new Map<string, number>();
    let decisions = 0;

    for (const profile of heldOutProfiles) {
      const context = makeContext(profile);
      for (let seedIndex = 0; seedIndex < 16; seedIndex += 1) {
        const seed = "m4-held-out-v2-" + seedIndex;
        const fatigueOffset = (seedIndex % 5) * 3;
        const state = makeState(profile, fatigueOffset);
        const first = planNpcAction(state, 9 + (seedIndex % 12), context, seed, profile.id);
        const second = planNpcAction(state, 9 + (seedIndex % 12), context, seed, profile.id);

        expect(second).toEqual(first);
        expect(["utility", "goal-plan"]).toContain(first.source);
        expect(scoreNpcActions(state, context).map((candidate) => candidate.action))
          .toContain(first.action);

        if (first.source === "goal-plan") {
          expect(first.action).toBe("travel");
          expect(first.goalPlan).toBeDefined();
          expect(first.goalPlan?.remainingTravelSteps).toBeLessThanOrEqual(4);
          expect(first.goalPlan?.steps[0]).toEqual({
            type: "travel",
            targetLocationId: first.destinationId,
          });
        } else {
          expect(first.goalPlan).toBeUndefined();
        }

        observedActions.add(first.action);
        actionCounts.set(first.action, (actionCounts.get(first.action) ?? 0) + 1);
        decisions += 1;
      }
    }

    expect(decisions).toBe(128);
    expect(observedActions.size).toBeGreaterThanOrEqual(4);
    expect([...actionCounts.values()].reduce((sum, count) => sum + count, 0)).toBe(decisions);
  });

  it("improves long-range goal reachability over the M4.1 adjacent-destination baseline", () => {
    const currentLocationId = "loc-start";
    const targetLocationId = "loc-destination";
    const m41AdjacentDestinationReachable =
      routeGraph[currentLocationId]?.includes(targetLocationId) ?? false;
    const m43BoundedRoute = findBoundedGoalRoute(
      currentLocationId,
      targetLocationId,
      routeGraph,
    );

    expect(m41AdjacentDestinationReachable).toBe(false);
    expect(m43BoundedRoute).toEqual([
      "loc-start",
      "loc-bamboo",
      "loc-market",
      "loc-mountain",
      "loc-destination",
    ]);
    expect((m43BoundedRoute?.length ?? 0) - 1).toBeLessThanOrEqual(4);
  });

  it("keeps unreachable and over-horizon destinations out of goal-route plans", () => {
    const graph = {
      a: ["b"],
      b: ["a", "c"],
      c: ["b", "d"],
      d: ["c", "e"],
      e: ["d", "f"],
      f: ["e"],
      isolated: [],
    };

    expect(findBoundedGoalRoute("a", "isolated", graph)).toBeNull();
    expect(findBoundedGoalRoute("a", "f", graph)).toBeNull();
  });
});
