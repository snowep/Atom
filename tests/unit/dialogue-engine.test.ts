import { describe, expect, it } from "vitest";
import { processPlayerDialogue } from "@/game/dialogue/engine";
import type { ConversationHistoryEntry, DialogueContext } from "@/game/dialogue/types";

const context: DialogueContext = {
  npcId: "npc-li-xue",
  npcName: "Li Xue",
  npcProfession: "Herbalist",
  playerName: "Tester",
  locationId: "loc-kaifeng",
  locationName: "Kaifeng",
  availableQuests: [
    {
      id: "restock-herbs",
      title: "A Herbalist's Request",
      description: "Gather three wild herbs.",
      aliases: ["wild herbs"],
      status: "completed",
      progress: 3,
      goal: 3,
    },
    {
      id: "clear-bandit",
      title: "Trouble in the Bamboo Grove",
      description: "A bandit has been troubling the road.",
      aliases: ["bandit", "trouble on the road"],
      status: "available",
      progress: 0,
      goal: 1,
    },
  ],
  activeQuests: [],
  npcActivity: "Preparing medicinal stock",
  recentEvents: [],
  affinity: 0,
  trust: 0,
  factionName: "Jade Ledger Guild",
  knownLocations: [],
};

describe("authored RIME dialogue graph", () => {
  it("selects Li Xue's bandit offer for the example greeting and free-text question", () => {
    const turn = processPlayerDialogue(
      "Hey Li Xue, I heard there was trouble on the road. Need any help?",
      context,
      [],
      "atom-rime-test-seed",
    );
    expect(turn.intent).toBe("ask_about_quest");
    expect(turn.nodeId).toBe("quest-offer-bandit");
    expect(turn.resolvedTopic).toBe("clear-bandit");
    expect(turn.npcResponse).toContain("bandit");
    expect(turn.effects).toEqual([]);
  });

  it("uses persisted topic context to accept the quest in the next turn", () => {
    const history: ConversationHistoryEntry[] = [{
      playerInput: "I heard there was trouble on the road.",
      npcResponse: "A bandit has been harassing travelers.",
      nodeId: "quest-offer-bandit",
      intent: "ask_about_quest",
      confidence: 0.95,
      resolvedTopic: "clear-bandit",
      createdAt: "2026-12-29T00:00:00.000Z",
    }];
    const turn = processPlayerDialogue("I'll deal with him.", context, history, "atom-rime-test-seed");
    expect(turn.intent).toBe("accept_quest");
    expect(turn.nodeId).toBe("accept-bandit");
    expect(turn.effects).toEqual([{ type: "acceptQuest", value: "clear-bandit" }]);
    expect(turn.conversationEnded).toBe(true);
  });

  it("answers world questions from this NPC's relevant episodic memories", () => {
    const memoryContext: DialogueContext = {
      ...context,
      worldClockHour: 24,
      npcMemories: [
        {
          summary: "A bandit was witnessed near the hidden eastern road.",
          eventType: "bandit-sighting",
          knowledgeKind: "witnessed",
          clockHour: 23,
        },
        {
          summary: "The herbalist collected roots by the river.",
          eventType: "resource-gathered",
          knowledgeKind: "witnessed",
          clockHour: 24,
        },
      ],
    };
    const turn = processPlayerDialogue(
      "What's happening near the bandit road?",
      memoryContext,
      [],
      "atom-rime-memory-test",
    );

    expect(turn.intent).toBe("ask_about_world");
    expect(turn.npcResponse).toContain("I know this directly");
    expect(turn.npcResponse).toContain("bandit");
    expect(turn.npcResponse).not.toContain("collected roots");
  });

  it("returns identical authored text for the same seed and turn index", () => {
    const input = "Hey, how are you?";
    const first = processPlayerDialogue(input, context, [], "same-seed");
    const second = processPlayerDialogue(input, context, [], "same-seed");
    expect(second.npcResponse).toBe(first.npcResponse);
    expect(second.nodeId).toBe(first.nodeId);
  });
});
