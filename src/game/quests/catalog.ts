import { z } from "zod";

export const QuestObjectiveSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("gather"),
    resourceId: z.enum(["wild-herb", "spirit-bamboo", "iron-sand", "mountain-ginseng"]),
    quantity: z.number().int().min(1).max(999),
    locationId: z.string().min(1).max(80),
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
    reward: { currency: 25 },
  }),
} satisfies Record<string, QuestDefinition>;

export type QuestId = keyof typeof QUEST_CATALOG;

export function getQuestDefinition(questId: string): QuestDefinition | null {
  return Object.prototype.hasOwnProperty.call(QUEST_CATALOG, questId)
    ? QUEST_CATALOG[questId as QuestId]
    : null;
}
