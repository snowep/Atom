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
      reward: { currency: 25, experience: 60 },
    });
  });

  it("contains fifteen unique, valid quests with resolvable NPCs and prerequisites", () => {
    const definitions = Object.values(QUEST_CATALOG);
    expect(definitions).toHaveLength(15);
    const ids = definitions.map((definition) => definition.id);
    expect(new Set(ids).size).toBe(ids.length);
    const npcIds = new Set(["npc-li-xue", "npc-chen-wei", "npc-old-du", "npc-shen-rui"]);
    const acceptanceChoices = definitions.map((definition) => definition.acceptanceChoiceId);
    const statusChoices = definitions.map((definition) => definition.statusChoiceId);
    expect(new Set(acceptanceChoices).size).toBe(acceptanceChoices.length);
    expect(new Set(statusChoices).size).toBe(statusChoices.length);

    for (const definition of definitions) {
      expect(definition.reward.experience).toBeGreaterThan(0);
      expect(definition.reward.experience).toBeLessThanOrEqual(1_000_000);
      expect(definition.acceptanceLabel.length).toBeGreaterThan(0);
      expect(definition.statusLabel.length).toBeGreaterThan(0);
      expect(npcIds.has(definition.giverNpcId)).toBe(true);
      expect(QuestDefinitionSchema.safeParse(definition).success).toBe(true);
      for (const prerequisite of definition.prerequisites) {
        expect(getQuestDefinition(prerequisite)).toBeTruthy();
        expect(prerequisite).not.toBe(definition.id);
      }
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

  it("provides new resource-to-equipment quest chains for the three-times-larger catalog", () => {
    expect(getQuestDefinition("gather-mountain-ginseng")).toMatchObject({
      giverNpcId: "npc-shen-rui",
      objective: { type: "gather", resourceId: "mountain-ginseng", quantity: 2, locationId: "loc-azure-peak" },
    });
    expect(getQuestDefinition("craft-ginseng-salve")).toMatchObject({
      objective: { type: "craft", itemId: "medicinal-salve", quantity: 2 },
      prerequisites: ["gather-mountain-ginseng"],
    });
    expect(getQuestDefinition("gather-iron-sand")).toMatchObject({
      giverNpcId: "npc-chen-wei",
      objective: { type: "gather", resourceId: "iron-sand", quantity: 4, locationId: "loc-jade-river" },
    });
    expect(getQuestDefinition("forge-chain-mail")).toMatchObject({
      objective: { type: "craft", itemId: "chain-mail", quantity: 1 },
      prerequisites: ["forge-chain-shirt"],
    });
    expect(getQuestDefinition("pack-travel-rations")).toMatchObject({
      giverNpcId: "npc-old-du",
      objective: { type: "craft", itemId: "travel-rations", quantity: 2 },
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
      reward: { currency: -1, experience: 60 },
    }).success).toBe(false);
    expect(QuestDefinitionSchema.safeParse({
      ...definition,
      reward: { currency: 25, experience: 0 },
    }).success).toBe(false);
  });
});
