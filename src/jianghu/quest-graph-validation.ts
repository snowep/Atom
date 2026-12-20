export type QuestGraphChoice = {
  id: string;
  /** Null means this choice completes the current quest path. */
  nextNodeId: string | null;
};

export type QuestGraphNode = {
  id: string;
  choices: readonly QuestGraphChoice[];
  giverNpcId?: string;
  /** Used when the authored quest giver is dead, missing or unavailable. */
  missingGiverFallbackNodeId?: string;
};

export type QuestGraphDefinition = {
  id: string;
  entryNodeId: string;
  nodes: readonly QuestGraphNode[];
  availableNpcIds?: readonly string[];
};

export type QuestGraphIssue = {
  code:
    | "missing-graph-id"
    | "missing-entry-node"
    | "duplicate-node-id"
    | "duplicate-choice-id"
    | "dangling-choice-target"
    | "dangling-giver-fallback"
    | "unreachable-node"
    | "missing-giver-no-fallback"
    | "non-terminating-branch"
    | "no-terminal-path";
  nodeId?: string;
  detail: string;
};

export type QuestGraphValidation = {
  valid: boolean;
  issues: QuestGraphIssue[];
  reachableNodeIds: string[];
  terminalReachableNodeIds: string[];
};

export function validateQuestGraph(graph: QuestGraphDefinition): QuestGraphValidation {
  const issues: QuestGraphIssue[] = [];
  if (!graph.id.trim()) issues.push({ code: "missing-graph-id", detail: "Quest graph ID is required." });

  const nodeById = new Map<string, QuestGraphNode>();
  for (const node of graph.nodes) {
    if (nodeById.has(node.id)) {
      issues.push({ code: "duplicate-node-id", nodeId: node.id, detail: `Node ID "${node.id}" is duplicated.` });
    } else {
      nodeById.set(node.id, node);
    }
    const choiceIds = new Set<string>();
    for (const choice of node.choices) {
      if (choiceIds.has(choice.id)) issues.push({ code: "duplicate-choice-id", nodeId: node.id, detail: `Choice ID "${choice.id}" is duplicated in node "${node.id}".` });
      choiceIds.add(choice.id);
      if (choice.nextNodeId !== null && !graph.nodes.some((candidate) => candidate.id === choice.nextNodeId)) {
        issues.push({ code: "dangling-choice-target", nodeId: node.id, detail: `Choice "${choice.id}" points to missing node "${choice.nextNodeId}".` });
      }
    }
    if (node.missingGiverFallbackNodeId && !graph.nodes.some((candidate) => candidate.id === node.missingGiverFallbackNodeId)) {
      issues.push({ code: "dangling-giver-fallback", nodeId: node.id, detail: `Missing-giver fallback points to absent node "${node.missingGiverFallbackNodeId}".` });
    }
  }

  if (!nodeById.has(graph.entryNodeId)) {
    issues.push({ code: "missing-entry-node", detail: `Entry node "${graph.entryNodeId}" does not exist.` });
  }

  const availableNpcs = new Set(graph.availableNpcIds ?? []);
  for (const node of graph.nodes) {
    if (node.giverNpcId && !availableNpcs.has(node.giverNpcId)) {
      if (!node.missingGiverFallbackNodeId || !nodeById.has(node.missingGiverFallbackNodeId)) {
        issues.push({ code: "missing-giver-no-fallback", nodeId: node.id, detail: `Quest giver "${node.giverNpcId}" is unavailable and has no valid fallback.` });
      }
    }
  }

  const reachable = new Set<string>();
  const pending = nodeById.has(graph.entryNodeId) ? [graph.entryNodeId] : [];
  while (pending.length) {
    const nodeId = pending.pop();
    if (!nodeId || reachable.has(nodeId)) continue;
    reachable.add(nodeId);
    const node = nodeById.get(nodeId);
    if (!node) continue;
    for (const choice of node.choices) if (choice.nextNodeId && nodeById.has(choice.nextNodeId)) pending.push(choice.nextNodeId);
    if (node.giverNpcId && !availableNpcs.has(node.giverNpcId) && node.missingGiverFallbackNodeId && nodeById.has(node.missingGiverFallbackNodeId)) {
      pending.push(node.missingGiverFallbackNodeId);
    }
  }

  for (const node of graph.nodes) {
    if (!reachable.has(node.id)) issues.push({ code: "unreachable-node", nodeId: node.id, detail: `Node "${node.id}" cannot be reached from the entry node.` });
  }

  const canReachTerminal = new Set<string>(
    graph.nodes
      .filter((node) => node.choices.length === 0 || node.choices.some((choice) => choice.nextNodeId === null))
      .map((node) => node.id),
  );
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of graph.nodes) {
      if (canReachTerminal.has(node.id)) continue;
      if (node.choices.some((choice) => choice.nextNodeId !== null && canReachTerminal.has(choice.nextNodeId))) {
        canReachTerminal.add(node.id);
        changed = true;
      }
      if (node.giverNpcId && !availableNpcs.has(node.giverNpcId) && node.missingGiverFallbackNodeId && canReachTerminal.has(node.missingGiverFallbackNodeId)) {
        canReachTerminal.add(node.id);
        changed = true;
      }
    }
  }

  for (const node of graph.nodes) {
    if (!reachable.has(node.id)) continue;
    if (!canReachTerminal.has(node.id)) {
      issues.push({ code: "no-terminal-path", nodeId: node.id, detail: `Node "${node.id}" has no route to a terminal quest outcome.` });
    }
    for (const choice of node.choices) {
      if (choice.nextNodeId && nodeById.has(choice.nextNodeId) && !canReachTerminal.has(choice.nextNodeId)) {
        issues.push({ code: "non-terminating-branch", nodeId: node.id, detail: `Choice "${choice.id}" leads to a branch with no terminal outcome.` });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    reachableNodeIds: [...reachable].sort(),
    terminalReachableNodeIds: [...canReachTerminal].sort(),
  };
}
