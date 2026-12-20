import assert from "node:assert/strict";
import test from "node:test";
import { validateQuestGraph } from "./quest-graph-validation";
import type { QuestGraphDefinition } from "./quest-graph-validation";

const validGraph: QuestGraphDefinition = {
  id: "missing-herbalist",
  entryNodeId: "start",
  availableNpcIds: ["village-elder"],
  nodes: [
    { id: "start", giverNpcId: "village-elder", choices: [{ id: "investigate", nextNodeId: "trail" }] },
    { id: "trail", choices: [{ id: "finish", nextNodeId: null }] },
  ],
};

test("valid authored quest graph reaches a terminal outcome", () => {
  const result = validateQuestGraph(validGraph);
  assert.equal(result.valid, true);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.reachableNodeIds, ["start", "trail"]);
});

test("validator detects dangling edges, duplicate IDs and unreachable nodes", () => {
  const result = validateQuestGraph({
    id: "broken",
    entryNodeId: "start",
    nodes: [
      { id: "start", choices: [{ id: "go", nextNodeId: "missing" }, { id: "go", nextNodeId: null }] },
      { id: "orphan", choices: [] },
      { id: "orphan", choices: [] },
    ],
  });
  assert.ok(result.issues.some((issue) => issue.code === "dangling-choice-target"));
  assert.ok(result.issues.some((issue) => issue.code === "duplicate-choice-id"));
  assert.ok(result.issues.some((issue) => issue.code === "duplicate-node-id"));
  assert.ok(result.issues.some((issue) => issue.code === "unreachable-node"));
});

test("validator detects closed loops and branches that cannot reach a terminal outcome", () => {
  const result = validateQuestGraph({
    id: "loop",
    entryNodeId: "start",
    nodes: [
      { id: "start", choices: [{ id: "loop", nextNodeId: "loop" }] },
      { id: "loop", choices: [{ id: "repeat", nextNodeId: "loop" }] },
    ],
  });
  assert.ok(result.issues.some((issue) => issue.code === "no-terminal-path"));
  assert.ok(result.issues.some((issue) => issue.code === "non-terminating-branch"));
});

test("cycles with a valid exit are allowed", () => {
  const result = validateQuestGraph({
    id: "loop-with-exit",
    entryNodeId: "start",
    nodes: [
      { id: "start", choices: [{ id: "enter", nextNodeId: "loop" }] },
      { id: "loop", choices: [{ id: "repeat", nextNodeId: "loop" }, { id: "leave", nextNodeId: "finish" }] },
      { id: "finish", choices: [] },
    ],
  });
  assert.equal(result.valid, true);
});

test("missing quest giver requires a valid fallback that can reach an ending", () => {
  const missing = validateQuestGraph({
    id: "dead-giver",
    entryNodeId: "start",
    availableNpcIds: [],
    nodes: [
      { id: "start", giverNpcId: "dead-npc", choices: [], missingGiverFallbackNodeId: "fallback" },
      { id: "fallback", choices: [{ id: "finish", nextNodeId: null }] },
    ],
  });
  assert.equal(missing.valid, true);
  const blocked = validateQuestGraph({
    id: "dead-giver-blocked",
    entryNodeId: "start",
    availableNpcIds: [],
    nodes: [{ id: "start", giverNpcId: "dead-npc", choices: [] }],
  });
  assert.ok(blocked.issues.some((issue) => issue.code === "missing-giver-no-fallback"));
});

test("validator rejects missing graph and entry IDs", () => {
  const result = validateQuestGraph({ id: "", entryNodeId: "missing", nodes: [] });
  assert.ok(result.issues.some((issue) => issue.code === "missing-graph-id"));
  assert.ok(result.issues.some((issue) => issue.code === "missing-entry-node"));
});
