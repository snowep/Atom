import { describe, expect, it } from "vitest";
import { findBoundedGoalRoute, planNpcAction, scoreNpcActions, type NpcPlanningContext } from "@/game/world/planner";
import { WorldNpcStateSchema, type WorldNpcState } from "@/game/world/types";

const baseState = WorldNpcStateSchema.parse({
  schemaVersion: 1,
  personality: { courage: 50, diligence: 50, sociability: 50, ambition: 50 },
  needs: { fatigue: 10, hunger: 10, qi: 80, wealth: 50 },
  goal: {
    kind: "gather",
    description: "Collect useful local materials",
    targetLocationId: "loc-bamboo-grove",
    progress: 0,
  },
  schedule: [],
  inventory: {},
  skills: { profession: 30, martial: 30 },
  factionId: null,
});

const defaultContext: NpcPlanningContext = {
  availableResourceCount: 3,
  nearbyNpcCount: 2,
  connectedLocationCount: 2,
  goalTargetConnected: true,
  goalLocationReached: false,
  currentLocationId: "loc-kaifeng",
  goalRoute: null,
};

type StateOverrides = {
  personality?: Partial<WorldNpcState["personality"]>;
  needs?: Partial<WorldNpcState["needs"]>;
  goal?: Partial<WorldNpcState["goal"]>;
  schedule?: WorldNpcState["schedule"];
  skills?: Partial<WorldNpcState["skills"]>;
};

function makeState(overrides: StateOverrides = {}): WorldNpcState {
  return WorldNpcStateSchema.parse({
    ...baseState,
    personality: { ...baseState.personality, ...overrides.personality },
    needs: { ...baseState.needs, ...overrides.needs },
    goal: { ...baseState.goal, ...overrides.goal },
    schedule: overrides.schedule ?? baseState.schedule,
    skills: { ...baseState.skills, ...overrides.skills },
  });
}

describe("M4 deterministic utility NPC planner", () => {
  it("finds a deterministic shortest route through connected locations", () => {
    const connections = {
      "loc-kaifeng": ["loc-jade-river", "loc-bamboo-grove"],
      "loc-jade-river": ["loc-kaifeng", "loc-market-road"],
      "loc-bamboo-grove": ["loc-kaifeng", "loc-market-road"],
      "loc-market-road": ["loc-jade-river", "loc-bamboo-grove", "loc-azure-peak"],
      "loc-azure-peak": ["loc-market-road"],
    };

    expect(findBoundedGoalRoute("loc-kaifeng", "loc-azure-peak", connections))
      .toEqual(["loc-kaifeng", "loc-bamboo-grove", "loc-market-road", "loc-azure-peak"]);
    expect(findBoundedGoalRoute("loc-kaifeng", "loc-azure-peak", connections))
      .toEqual(findBoundedGoalRoute("loc-kaifeng", "loc-azure-peak", connections));
  });

  it("returns no route when the target is disconnected or beyond the planning horizon", () => {
    const connections = {
      a: ["b"],
      b: ["a", "c"],
      c: ["b", "d"],
      d: ["c", "e"],
      e: ["d", "f"],
      f: ["e"],
      isolated: [],
    };

    expect(findBoundedGoalRoute("a", "isolated", connections)).toBeNull();
    expect(findBoundedGoalRoute("a", "f", connections)).toBeNull();
    expect(findBoundedGoalRoute("a", "e", connections, 4)).toEqual(["a", "b", "c", "d", "e"]);
    expect(() => findBoundedGoalRoute("a", "f", connections, 0)).toThrow(RangeError);
    expect(() => findBoundedGoalRoute("a", "f", connections, 5)).toThrow(RangeError);
  });

  it("follows the first step of a multi-hop goal plan and includes the final goal action", () => {
    const state = makeState({
      personality: { diligence: 100, ambition: 100, sociability: 0 },
      needs: { fatigue: 0, hunger: 0, qi: 100, wealth: 100 },
      goal: { kind: "train", targetLocationId: "loc-azure-peak" },
      skills: { profession: 10, martial: 0 },
    });
    const context: NpcPlanningContext = {
      ...defaultContext,
      availableResourceCount: 0,
      nearbyNpcCount: 0,
      connectedLocationCount: 2,
      goalTargetConnected: false,
      goalLocationReached: false,
      currentLocationId: "loc-kaifeng",
      goalRoute: ["loc-kaifeng", "loc-bamboo-grove", "loc-azure-peak"],
    };
    const plan = planNpcAction(state, 11, context, "goal-route-seed", "npc-traveler");

    expect(plan.action).toBe("travel");
    expect(plan.source).toBe("goal-plan");
    expect(plan.destinationId).toBe("loc-bamboo-grove");
    expect(plan.goalPlan?.remainingTravelSteps).toBe(2);
    expect(plan.goalPlan?.steps).toEqual([
      { type: "travel", targetLocationId: "loc-bamboo-grove" },
      { type: "travel", targetLocationId: "loc-azure-peak" },
      { type: "goal-action", action: "train", locationId: "loc-azure-peak" },
    ]);
  });

  it("recomputes the next hop after the NPC moves instead of retaining a stale route", () => {
    const state = makeState({
      goal: { kind: "gather", targetLocationId: "loc-azure-peak" },
    });
    const context: NpcPlanningContext = {
      ...defaultContext,
      currentLocationId: "loc-bamboo-grove",
      goalTargetConnected: true,
      goalRoute: ["loc-bamboo-grove", "loc-azure-peak"],
    };
    const plan = planNpcAction(state, 12, context, "goal-route-seed", "npc-traveler");

    expect(plan.source).toBe("goal-plan");
    expect(plan.destinationId).toBe("loc-azure-peak");
    expect(plan.goalPlan?.route[0]).toBe("loc-bamboo-grove");
  });

  it("lets severe fatigue interrupt a multi-step route until recovery is needed", () => {
    const state = makeState({
      personality: { diligence: 100, ambition: 100, sociability: 0 },
      needs: { fatigue: 98, hunger: 0, qi: 100, wealth: 100 },
      goal: { kind: "train", targetLocationId: "loc-azure-peak" },
      skills: { profession: 10, martial: 0 },
    });
    const context: NpcPlanningContext = {
      ...defaultContext,
      availableResourceCount: 0,
      nearbyNpcCount: 0,
      connectedLocationCount: 2,
      currentLocationId: "loc-kaifeng",
      goalRoute: ["loc-kaifeng", "loc-bamboo-grove", "loc-azure-peak"],
    };
    const plan = planNpcAction(state, 11, context, "goal-route-seed", "npc-exhausted");

    expect(plan.action).toBe("rest");
    expect(plan.source).toBe("utility");
    expect(plan.goalPlan).toBeUndefined();
  });

  it("prioritizes the goal action after the NPC reaches its target location", () => {
    const state = makeState({
      personality: { diligence: 100, ambition: 100, sociability: 0 },
      needs: { fatigue: 10, hunger: 0, qi: 100, wealth: 100 },
      goal: { kind: "train", targetLocationId: "loc-azure-peak" },
      skills: { profession: 10, martial: 0 },
    });
    const plan = planNpcAction(state, 11, {
      ...defaultContext,
      connectedLocationCount: 1,
      goalTargetConnected: false,
      goalLocationReached: true,
      currentLocationId: "loc-azure-peak",
      goalRoute: null,
    }, "goal-route-seed", "npc-disciple");

    expect(plan.action).toBe("train");
    expect(plan.source).toBe("utility");
  });

  it("prioritizes eating when hunger is high and food is available", () => {
    const state = makeState({
      needs: { fatigue: 10, hunger: 82, qi: 80, wealth: 50 },
      goal: { kind: "train", targetLocationId: null },
    });
    const actions = scoreNpcActions(state, {
      ...defaultContext,
      availableFoodCount: 4,
      availableResourceCount: 0,
      nearbyNpcCount: 0,
      connectedLocationCount: 0,
    });

    expect(actions[0]?.action).toBe("eat");
    expect(actions[0]?.reasons).toContain("urgent-hunger");
  });

  it("does not recommend eating when no carried or local market food exists", () => {
    const state = makeState({ needs: { hunger: 95 } });
    const actions = scoreNpcActions(state, {
      ...defaultContext,
      availableFoodCount: 0,
      availableResourceCount: 0,
      nearbyNpcCount: 0,
      connectedLocationCount: 0,
    });

    expect(actions.map((candidate) => candidate.action)).not.toContain("eat");
  });

  it("preserves daily schedule commitments before evaluating utility", () => {
    const state = makeState({ schedule: [{ hour: 10, action: "work" }] });
    const plan = planNpcAction(state, 10, defaultContext, "held-out-a", "npc-test");

    expect(plan).toEqual({ action: "work", source: "schedule", candidates: [] });
  });

  it("selects a feasible persistent goal when needs do not demand an override", () => {
    const state = makeState({
      personality: { diligence: 80 },
      needs: { fatigue: 10, qi: 70, wealth: 30 },
      goal: { kind: "gather", targetLocationId: null },
    });
    const plan = planNpcAction(state, 11, defaultContext, "held-out-b", "npc-herbalist");

    expect(plan.source).toBe("utility");
    expect(plan.action).toBe("gather");
    expect(plan.candidates[0]?.reasons).toContain("persistent-goal-alignment");
  });

  it("prioritizes recovery when severe fatigue outweighs a gathering goal", () => {
    const state = makeState({
      personality: { diligence: 90 },
      needs: { fatigue: 96, qi: 70, wealth: 30 },
      goal: { kind: "gather" },
    });
    const plan = planNpcAction(state, 11, defaultContext, "held-out-c", "npc-exhausted");

    expect(plan.action).toBe("rest");
    expect(plan.candidates[0]?.reasons).toContain("fatigue-recovery");
  });

  it("does not score unavailable gathering, social, or travel actions", () => {
    const state = makeState({ goal: { kind: "gather" } });
    const context: NpcPlanningContext = {
      availableResourceCount: 0,
      nearbyNpcCount: 0,
      connectedLocationCount: 0,
      goalTargetConnected: false,
      goalLocationReached: false,
    };
    const actions = scoreNpcActions(state, context).map((candidate) => candidate.action);

    expect(actions).toContain("rest");
    expect(actions).toContain("work");
    expect(actions).toContain("train");
    expect(actions).not.toContain("gather");
    expect(actions).not.toContain("socialize");
    expect(actions).not.toContain("travel");
  });

  it("does not recommend travel after the NPC has reached its goal location", () => {
    const state = makeState({ goal: { kind: "travel", targetLocationId: "loc-kaifeng" } });
    const context = {
      ...defaultContext,
      goalLocationReached: true,
      goalTargetConnected: false,
    };

    expect(scoreNpcActions(state, context).map((candidate) => candidate.action)).not.toContain("travel");
  });

  it("stops routing and gathering once a bounded gathering goal is complete", () => {
    const state = makeState({
      goal: { kind: "gather", targetLocationId: "loc-bamboo-grove", progress: 3 },
    });
    const context: NpcPlanningContext = {
      ...defaultContext,
      goalTargetConnected: false,
      goalLocationReached: true,
      currentLocationId: "loc-bamboo-grove",
      goalRoute: null,
    };
    const candidates = scoreNpcActions(state, context);
    const plan = planNpcAction(state, 13, context, "bounded-goal-seed", "npc-herbalist");

    expect(candidates.map((candidate) => candidate.action)).not.toContain("gather");
    expect(candidates.some((candidate) => candidate.reasons.includes("persistent-goal-alignment"))).toBe(false);
    expect(plan.goalPlan).toBeUndefined();
  });

  it("uses personality and goal differences to produce distinct behavior", () => {
    const scenarios: Array<{ expected: WorldNpcState["goal"]["kind"]; state: WorldNpcState; context: NpcPlanningContext }> = [
      {
        expected: "socialize",
        state: makeState({
          personality: { diligence: 0, sociability: 100, ambition: 0 },
          needs: { fatigue: 0, qi: 100, wealth: 100 },
          goal: { kind: "gather", targetLocationId: null },
          skills: { profession: 0, martial: 100 },
        }),
        context: { ...defaultContext, availableResourceCount: 0, nearbyNpcCount: 3, connectedLocationCount: 0, goalTargetConnected: false },
      },
      {
        expected: "work",
        state: makeState({
          personality: { diligence: 100, sociability: 0, ambition: 0 },
          needs: { fatigue: 0, qi: 100, wealth: 10 },
          goal: { kind: "work" },
          skills: { profession: 70, martial: 100 },
        }),
        context: { ...defaultContext, availableResourceCount: 0, nearbyNpcCount: 0, connectedLocationCount: 0, goalTargetConnected: false },
      },
      {
        expected: "train",
        state: makeState({
          personality: { diligence: 0, sociability: 0, ambition: 100 },
          needs: { fatigue: 0, qi: 100, wealth: 100 },
          goal: { kind: "train" },
          skills: { profession: 0, martial: 5 },
        }),
        context: { ...defaultContext, availableResourceCount: 0, nearbyNpcCount: 0, connectedLocationCount: 0, goalTargetConnected: false },
      },
      {
        expected: "gather",
        state: makeState({
          personality: { diligence: 100, sociability: 0, ambition: 0 },
          needs: { fatigue: 0, qi: 30, wealth: 10 },
          goal: { kind: "gather", targetLocationId: null },
          skills: { profession: 0, martial: 100 },
        }),
        context: { ...defaultContext, availableResourceCount: 3, nearbyNpcCount: 0, connectedLocationCount: 0, goalTargetConnected: false },
      },
      {
        expected: "travel",
        state: makeState({
          personality: { diligence: 30, sociability: 0, ambition: 100 },
          needs: { fatigue: 0, qi: 100, wealth: 100 },
          goal: { kind: "travel", targetLocationId: "loc-jade-river" },
          skills: { profession: 0, martial: 100 },
        }),
        context: { ...defaultContext, availableResourceCount: 0, nearbyNpcCount: 0, connectedLocationCount: 1, goalTargetConnected: true },
      },
    ];

    const observed = new Set<string>();
    for (const scenario of scenarios) {
      for (let index = 0; index < 12; index += 1) {
        const seed = "m4-held-out-seed-" + String(index);
        const state = makeState({
          personality: scenario.state.personality,
          needs: {
            ...scenario.state.needs,
            // Held-out fatigue values vary without changing each scenario's intended decision.
            fatigue: Math.max(0, scenario.state.needs.fatigue + (index % 4)),
          },
          goal: scenario.state.goal,
          skills: scenario.state.skills,
        });
        const first = planNpcAction(state, 11, scenario.context, seed, "held-out-npc");
        const second = planNpcAction(state, 11, scenario.context, seed, "held-out-npc");

        expect(first.action).toBe(scenario.expected);
        expect(second.action).toBe(first.action);
        expect(first.source).toBe("utility");
        observed.add(first.action);
      }
    }

    expect(observed.size).toBeGreaterThanOrEqual(5);
  });

  it("returns the same result for the same state, seed, NPC, and world hour", () => {
    const state = makeState({
      personality: { ambition: 67, sociability: 67 },
      goal: { kind: "train" },
    });
    const first = planNpcAction(state, 37, defaultContext, "stable-world-seed", "npc-stable");
    const second = planNpcAction(state, 37, defaultContext, "stable-world-seed", "npc-stable");

    expect(second).toEqual(first);
  });
});
