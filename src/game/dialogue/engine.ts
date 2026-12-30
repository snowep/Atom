import { deterministicInt } from "@/game/world/simulation";
import { retrieveRelevantNpcMemories } from "./memory";
import { resolveContext, type ContextHistoryEntry } from "./context";
import { classifyIntent } from "./intents";
import { getGraphForNpc, checkDialogueConditions } from "./nodes";
import { LI_XUE_GRAPH } from "./graphs/li-xue";
import { normalizeInput } from "./normalizer";
import type { ConversationHistoryEntry, DialogueContext, DialogueEffect, DialogueTurn } from "./types";

function interpolate(text: string, ctx: DialogueContext, resolvedTopic: string | null, npcMemory: string): string {
  const quest = resolvedTopic ? ctx.availableQuests.find((entry) => entry.id === resolvedTopic) : undefined;
  const questProgress = quest ? String(quest.progress) : "0";
  const questGoal = quest ? String(quest.goal) : "0";
  return text
    .replace(/\{playerName\}/g, ctx.playerName)
    .replace(/\{npcName\}/g, ctx.npcName)
    .replace(/\{npcProfession\}/g, ctx.npcProfession.toLowerCase())
    .replace(/\{locationName\}/g, ctx.locationName)
    .replace(/\{npcActivity\}/g, ctx.npcActivity.toLowerCase())
    .replace(/\{factionName\}/g, ctx.factionName ?? "the local factions")
    .replace(/\{questTitle\}/g, quest?.title ?? "that request")
    .replace(/\{questDescription\}/g, quest?.description ?? "I have a task that needs doing.")
    .replace(/\{questProgress\}/g, questProgress)
    .replace(/\{questGoal\}/g, questGoal)
    .replace(/\{npcMemory\}/g, npcMemory);
}

function selectNodeVariation(
  node: { text: string; variations?: string[] },
  seed: string,
  npcId: string,
  nodeId: string,
  turnIndex: number,
): string {
  const variations = node.variations ?? [];
  if (variations.length === 0) return node.text;
  const index = deterministicInt(seed, npcId + ":dialogue:" + nodeId + ":" + turnIndex, 0, variations.length - 1);
  return variations[index] ?? node.text;
}

/** Pure rule engine: it selects authored dialogue and effects without model calls or I/O. */
export function processPlayerDialogue(
  playerInput: string,
  ctx: DialogueContext,
  conversationHistory: ConversationHistoryEntry[],
  worldSeed: string,
): DialogueTurn {
  const normalized = normalizeInput(playerInput);
  const match = classifyIntent(normalized);
  const history: ContextHistoryEntry[] = conversationHistory.map((turn) => ({
    intent: turn.intent,
    resolvedTopic: turn.resolvedTopic,
  }));
  const resolved = resolveContext(match, ctx, history);
  const relevantMemories = retrieveRelevantNpcMemories(
    ctx.npcMemories ?? [],
    playerInput,
    ctx.worldClockHour ?? 0,
    3,
  );
  const latestKnownMemory = resolved.match.intent === "ask_about_world"
    ? [...(ctx.npcMemories ?? [])]
      .filter((memory) => memory.clockHour <= (ctx.worldClockHour ?? 0))
      .sort((left, right) => right.clockHour - left.clockHour)[0]
    : undefined;
  const selectedMemory = relevantMemories[0] ?? latestKnownMemory;
  const npcMemory = selectedMemory
    ? (selectedMemory.knowledgeKind === "witnessed"
      ? "I know this directly: "
      : "I heard this through a local rumor: ") + selectedMemory.summary
    : resolved.match.intent === "ask_about_world" ? "I have no recent account to share." : "";
  const graph = getGraphForNpc(ctx.npcId, ctx, LI_XUE_GRAPH);

  let nodeId: string | null = null;
  for (const candidateId of graph.intentNodes[resolved.match.intent] ?? []) {
    const candidate = graph.nodes[candidateId];
    if (!candidate) continue;
    if (!checkDialogueConditions(candidate.conditions, ctx, resolved.resolvedTopic)) continue;
    nodeId = candidateId;
    break;
  }

  if (!nodeId && resolved.match.intent === "greet") nodeId = graph.greetingNodeId;
  if (!nodeId && resolved.match.intent === "farewell") nodeId = graph.farewellNodeId;
  if (!nodeId) nodeId = graph.fallbackNodeId;

  const node = graph.nodes[nodeId] ?? graph.nodes[graph.fallbackNodeId];
  const selectedText = selectNodeVariation(node, worldSeed, ctx.npcId, nodeId, conversationHistory.length);
  const effects: DialogueEffect[] = node.effects ?? [];

  return {
    playerInput,
    npcResponse: interpolate(selectedText, ctx, resolved.resolvedTopic, npcMemory),
    nodeId,
    intent: resolved.match.intent,
    confidence: resolved.finalScore,
    resolvedTopic: resolved.resolvedTopic,
    effects,
    effectsApplied: [],
    conversationEnded: !node.continues,
  };
}
