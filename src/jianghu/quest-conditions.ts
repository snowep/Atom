import type { WorldProjection } from "./world-simulation";

export type Truth = "true" | "false" | "unknown";
export type NumericOperator = "eq" | "gt" | "gte" | "lt" | "lte";

export type QuestCondition =
  | { kind: "all"; conditions: QuestCondition[] }
  | { kind: "any"; conditions: QuestCondition[] }
  | { kind: "not"; condition: QuestCondition }
  | { kind: "npc-status"; npcId: string; status: "alive" | "dead" }
  | { kind: "resource-stock"; nodeId: string; operator: NumericOperator; value: number }
  | { kind: "location-discovered"; locationId: string }
  | { kind: "structure-status"; structureId: string; status: "intact" | "destroyed" }
  | { kind: "market-stock"; marketId: string; itemId: string; operator: NumericOperator; value: number }
  | { kind: "territory-controlled"; regionId: string; factionId: string }
  | { kind: "quest-flag"; flag: string; value?: boolean }
  | { kind: "quest-completed"; questId: string };

export type QuestConditionContext = {
  completedQuestIds?: readonly string[];
  flags?: Readonly<Record<string, boolean>>;
};

export type QuestBranch<T> = {
  id: string;
  value: T;
  when: QuestCondition;
};

export type QuestBranchResolution<T> =
  | { status: "selected"; branchId: string; value: T }
  | { status: "waiting"; unresolvedBranchIds: string[] }
  | { status: "fallback"; value: T }
  | { status: "unmatched" };

function compare(actual: number, operator: NumericOperator, expected: number): boolean {
  switch (operator) {
    case "eq": return actual === expected;
    case "gt": return actual > expected;
    case "gte": return actual >= expected;
    case "lt": return actual < expected;
    case "lte": return actual <= expected;
  }
}

function allTruth(values: Truth[]): Truth {
  if (values.includes("false")) return "false";
  return values.includes("unknown") ? "unknown" : "true";
}

function anyTruth(values: Truth[]): Truth {
  if (values.includes("true")) return "true";
  return values.includes("unknown") ? "unknown" : "false";
}

export function evaluateQuestCondition(
  condition: QuestCondition,
  world: WorldProjection,
  context: QuestConditionContext = {},
): Truth {
  switch (condition.kind) {
    case "all":
      return allTruth(condition.conditions.map((child) => evaluateQuestCondition(child, world, context)));
    case "any":
      return anyTruth(condition.conditions.map((child) => evaluateQuestCondition(child, world, context)));
    case "not": {
      const result = evaluateQuestCondition(condition.condition, world, context);
      return result === "unknown" ? "unknown" : result === "true" ? "false" : "true";
    }
    case "npc-status": {
      const npc = world.npcs[condition.npcId];
      return npc ? (npc.status === condition.status ? "true" : "false") : "unknown";
    }
    case "resource-stock": {
      const node = world.resources[condition.nodeId];
      return node ? (compare(node.stock, condition.operator, condition.value) ? "true" : "false") : "unknown";
    }
    case "location-discovered":
      return world.discoveries[condition.locationId] ? "true" : "unknown";
    case "structure-status": {
      const structure = world.structures[condition.structureId];
      return structure ? (structure.status === condition.status ? "true" : "false") : "unknown";
    }
    case "market-stock": {
      const item = world.markets[`${condition.marketId}:${condition.itemId}`];
      return item ? (compare(item.stock, condition.operator, condition.value) ? "true" : "false") : "unknown";
    }
    case "territory-controlled": {
      const territory = world.territories[condition.regionId];
      return territory ? (territory.controllerFactionId === condition.factionId ? "true" : "false") : "unknown";
    }
    case "quest-flag": {
      const value = context.flags?.[condition.flag];
      if (value === undefined) return "unknown";
      return value === (condition.value ?? true) ? "true" : "false";
    }
    case "quest-completed":
      return context.completedQuestIds === undefined
        ? "unknown"
        : context.completedQuestIds.includes(condition.questId) ? "true" : "false";
  }
}

export function resolveQuestBranches<T>(
  branches: readonly QuestBranch<T>[],
  world: WorldProjection,
  context: QuestConditionContext = {},
  fallback?: T,
): QuestBranchResolution<T> {
  const unresolvedBranchIds: string[] = [];
  for (const branch of branches) {
    const result = evaluateQuestCondition(branch.when, world, context);
    if (result === "unknown") {
      unresolvedBranchIds.push(branch.id);
      break;
    }
    if (result === "true") {
      return { status: "selected", branchId: branch.id, value: branch.value };
    }
  }
  if (unresolvedBranchIds.length > 0) return { status: "waiting", unresolvedBranchIds };
  return fallback === undefined ? { status: "unmatched" } : { status: "fallback", value: fallback };
}
