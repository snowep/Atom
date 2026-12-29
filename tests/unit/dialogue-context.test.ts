import { describe, expect, it } from "vitest";
import { resolveContext } from "@/game/dialogue/context";
import { classifyIntent } from "@/game/dialogue/intents";
import { normalizeInput } from "@/game/dialogue/normalizer";
import type { DialogueContext } from "@/game/dialogue/types";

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
      description: "Gather wild herbs.",
      aliases: ["herbs", "herbal stock"],
      status: "completed",
      progress: 3,
      goal: 3,
    },
    {
      id: "clear-bandit",
      title: "Trouble in the Bamboo Grove",
      description: "A bandit has been harassing travelers along the grove road.",
      aliases: ["bandit", "trouble on the road", "harassing travelers"],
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
  knownLocations: [{ id: "loc-bamboo-grove", name: "Whispering Bamboo Grove", aliases: ["wilderness"] }],
};

describe("RIME context resolver", () => {
  it("binds a road-trouble topic to the bandit quest", () => {
    const match = classifyIntent(normalizeInput("I heard there was trouble on the road."));
    const resolved = resolveContext(match, context, []);
    expect(resolved.resolvedTopic).toBe("clear-bandit");
    expect(resolved.finalScore).toBeGreaterThanOrEqual(match.score);
    expect(resolved.finalScore).toBeLessThanOrEqual(1);
  });

  it("uses the most recently discussed NPC topic for a short acceptance", () => {
    const match = classifyIntent(normalizeInput("I'll deal with him."));
    const resolved = resolveContext(match, context, [
      { intent: "ask_about_quest", resolvedTopic: "clear-bandit" },
    ]);
    expect(resolved.resolvedTopic).toBe("clear-bandit");
  });

  it("does not unlock a quest whose prerequisite is incomplete", () => {
    const lockedContext: DialogueContext = {
      ...context,
      availableQuests: context.availableQuests.map((quest) =>
        quest.id === "clear-bandit" ? { ...quest, status: "locked" } : quest,
      ),
    };
    const match = classifyIntent(normalizeInput("I heard there was trouble on the road."));
    const resolved = resolveContext(match, lockedContext, []);
    expect(resolved.resolvedTopic).toBe("clear-bandit");
  });
});
