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
