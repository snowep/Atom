import { describe, expect, it } from "vitest";
import { planNpcAction, scoreNpcActions, type NpcPlanningContext } from "@/game/world/planner";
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
  it("preserves daily schedule commitments before evaluating utility", () => {
    const state = makeState({ schedule: [{ hour: 10, action: "work" }] });
    const plan = planNpcAction(state, 10, defaultContext, "held-out-a", "npc-test");

    expect(plan).toEqual({ action: "work", source: "schedule", candidates: [] });
  });

  it("selects a feasible persistent goal when needs do not demand an override", () => {
    const state = makeState({
      personality: { diligence: 80 },
      needs: { fatigue: 10, qi: 70, wealth: 30 },
      goal: { kind: "gather" },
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

  it("uses personality and goal differences to produce distinct behavior", () => {
    const scenarios: Array<{ expected: WorldNpcState["goal"]["kind"]; state: WorldNpcState; context: NpcPlanningContext }> = [
      {
        expected: "socialize",
        state: makeState({
          personality: { diligence: 0, sociability: 100, ambition: 0 },
          needs: { fatigue: 0, qi: 100, wealth: 100 },
          goal: { kind: "gather" },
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
          goal: { kind: "gather" },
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
