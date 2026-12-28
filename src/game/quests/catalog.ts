import { z } from "zod";
import { EquipmentItemIdSchema } from "@/game/items/catalog";

export const QuestObjectiveSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("gather"),
    resourceId: z.enum(["wild-herb", "spirit-bamboo", "iron-sand", "mountain-ginseng"]),
    quantity: z.number().int().min(1).max(999),
    locationId: z.string().min(1).max(80),
  }),
  z.object({
    type: z.literal("defeat"),
    enemyId: z.string().min(1).max(80),
    quantity: z.number().int().min(1).max(99),
  }),
  z.object({
    type: z.literal("craft"),
    itemId: EquipmentItemIdSchema,
    quantity: z.number().int().min(1).max(99),
  }),
]);
export type QuestObjective = z.infer<typeof QuestObjectiveSchema>;

export const QuestDefinitionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).max(80),
  version: z.number().int().positive(),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(1000),
  giverNpcId: z.string().min(1).max(80),
  acceptanceChoiceId: z.string().min(1).max(80),
  acceptanceReply: z.string().min(1).max(1000),
  progressReply: z.string().min(1).max(1000),
  completionReply: z.string().min(1).max(1000),
  objective: QuestObjectiveSchema,
  prerequisites: z.array(z.string().min(1).max(80)).default([]),
  failure: z.object({ timeLimitHours: z.number().int().min(1).max(720) }).optional(),
  reward: z.object({ currency: z.number().int().min(0).max(1_000_000) }),
});
export type QuestDefinition = z.infer<typeof QuestDefinitionSchema>;

export const QUEST_CATALOG = {
  "restock-herbs": QuestDefinitionSchema.parse({
    id: "restock-herbs",
    version: 1,
    title: "A Herbalist's Request",
    description: "Li Xue needs three wild herbs from the Whispering Bamboo Grove.",
    giverNpcId: "npc-li-xue",
    acceptanceChoiceId: "ask-for-work",
    acceptanceReply: "Li Xue asks you to gather three wild herbs from the Whispering Bamboo Grove. Bring them back and she will pay 25 copper.",
    progressReply: "Li Xue is waiting for the herbs. You have gathered {progress} of {goal}.",
    completionReply: "Li Xue thanks you for completing the herb request.",
    objective: { type: "gather", resourceId: "wild-herb", quantity: 3, locationId: "loc-bamboo-grove" },
    prerequisites: [],
    failure: { timeLimitHours: 72 },
    reward: { currency: 25 },
  }),
  "clear-bandit": QuestDefinitionSchema.parse({
    id: "clear-bandit",
    version: 1,
    title: "Trouble in the Bamboo Grove",
    description: "A bandit has been harassing travelers along the grove path. Defeat the bandit and make the route safer.",
    giverNpcId: "npc-li-xue",
    acceptanceChoiceId: "ask-about-bandits",
    acceptanceReply: "Li Xue asks you to deal with the bandit troubling the Bamboo Grove. Return when the path is safe.",
    progressReply: "The bandit is still a threat. Defeated: {progress} of {goal}.",
    completionReply: "Li Xue is relieved to hear the bandit has been defeated. She rewards you for protecting the road.",
    objective: { type: "defeat", enemyId: "bamboo-grove-bandit", quantity: 1 },
    prerequisites: ["restock-herbs"],
    failure: { timeLimitHours: 24 },
    reward: { currency: 40 },
  }),
  "craft-salve": QuestDefinitionSchema.parse({
    id: "craft-salve",
    version: 1,
    title: "A Salve for the Road",
    description: "Prepare one medicinal salve at the Kaifeng herbalist station.",
    giverNpcId: "npc-li-xue",
    acceptanceChoiceId: "ask-about-salve",
    acceptanceReply: "Li Xue shares a salve recipe. Prepare one medicinal salve at the herbalist station and bring word back.",
    progressReply: "Li Xue is waiting for the salve. Crafted: {progress} of {goal}.",
    completionReply: "Li Xue examines the salve and rewards your careful work.",
    objective: { type: "craft", itemId: "medicinal-salve", quantity: 1 },
    prerequisites: ["restock-herbs"],
    failure: { timeLimitHours: 48 },
    reward: { currency: 10 },
  }),
} satisfies Record<string, QuestDefinition>;

export type QuestId = keyof typeof QUEST_CATALOG;

export function getQuestDefinition(questId: string): QuestDefinition | null {
  return Object.prototype.hasOwnProperty.call(QUEST_CATALOG, questId)
    ? QUEST_CATALOG[questId as QuestId]
    : null;
}
