import { describe, expect, it } from "vitest";
import { getQuestDefinition, QUEST_CATALOG, QuestDefinitionSchema } from "@/game/quests/catalog";

describe("versioned quest catalog", () => {
  it("exposes the herbalist quest with a versioned gather objective and fixed reward", () => {
    const quest = getQuestDefinition("restock-herbs");
    expect(quest).toMatchObject({
      id: "restock-herbs",
      version: 1,
      giverNpcId: "npc-li-xue",
      objective: {
        type: "gather",
        resourceId: "wild-herb",
        quantity: 3,
        locationId: "loc-bamboo-grove",
      },
      reward: { currency: 25 },
    });
  });

  it("defines unique player-facing acceptance and status choices for every quest", () => {
    const definitions = Object.values(QUEST_CATALOG);
    const acceptanceChoices = definitions.map((definition) => definition.acceptanceChoiceId);
    const statusChoices = definitions.map((definition) => definition.statusChoiceId);
    expect(new Set(acceptanceChoices).size).toBe(acceptanceChoices.length);
    expect(new Set(statusChoices).size).toBe(statusChoices.length);
    for (const definition of definitions) {
      expect(definition.acceptanceLabel.length).toBeGreaterThan(0);
      expect(definition.statusLabel.length).toBeGreaterThan(0);
      expect(QuestDefinitionSchema.safeParse(definition).success).toBe(true);
    }
  });

  it("includes a gather-to-craft training staff quest chain", () => {
    expect(getQuestDefinition("gather-spirit-bamboo")).toMatchObject({
      objective: { type: "gather", resourceId: "spirit-bamboo", quantity: 3, locationId: "loc-bamboo-grove" },
      prerequisites: ["restock-herbs"],
    });
    expect(getQuestDefinition("craft-training-staff")).toMatchObject({
      objective: { type: "craft", itemId: "wooden-staff", quantity: 1 },
      prerequisites: ["gather-spirit-bamboo"],
    });
  });

  it("returns null for unknown quest identifiers", () => {
    expect(getQuestDefinition("not-a-quest")).toBeNull();
  });

  it("rejects invalid objective quantities and reward values", () => {
    const definition = QUEST_CATALOG["restock-herbs"];
    expect(QuestDefinitionSchema.safeParse({
      ...definition,
      objective: { ...definition.objective, quantity: 0 },
    }).success).toBe(false);
    expect(QuestDefinitionSchema.safeParse({
      ...definition,
      reward: { currency: -1 },
    }).success).toBe(false);
  });
});
