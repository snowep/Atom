import type { SuccessionQuestAvailableEvent } from "./character-lifecycle";

export type SuccessorQuest = {
  id: string;
  sourceEventId: string;
  sourceCharacterId: string;
  legendaryClassId: string;
  title: string;
  description: string;
  status: "available" | "in-progress" | "completed";
  rewardId: string;
  availableAtGameMinute: number;
};

export type SuccessorQuestProjection = {
  quests: SuccessorQuest[];
  added: boolean;
};

/**
 * Materializes the succession event as an immediately visible quest record.
 * The record grants only the "Descendant of ..." progression reward on completion;
 * it does not claim or assign the deceased holder's unique title.
 */
export function projectSuccessorQuest(
  existing: readonly SuccessorQuest[],
  event: SuccessionQuestAvailableEvent,
): SuccessorQuestProjection {
  const duplicate = existing.find((quest) => quest.sourceEventId === event.id);
  if (duplicate) return { quests: [...existing], added: false };

  const readableClass = event.legendaryClassId
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  const quest: SuccessorQuest = {
    id: event.questId,
    sourceEventId: event.id,
    sourceCharacterId: event.sourceCharacterId,
    legendaryClassId: event.legendaryClassId,
    title: `The Legacy of the ${readableClass}`,
    description: `The previous ${readableClass} has died. Their passing has opened a path for a successor. Seek the traces of their life and prove that you understand the legacy they left behind.`,
    status: "available",
    rewardId: event.rewardId,
    availableAtGameMinute: event.availableAtGameMinute,
  };
  return { quests: [...existing, quest], added: true };
}

export function completeSuccessorQuest(
  quests: readonly SuccessorQuest[],
  questId: string,
): { quests: SuccessorQuest[]; rewardId: string | null } {
  const index = quests.findIndex((quest) => quest.id === questId);
  if (index < 0) return { quests: [...quests], rewardId: null };
  const quest = quests[index];
  if (quest.status === "completed") return { quests: [...quests], rewardId: null };
  const next = [...quests];
  next[index] = { ...quest, status: "completed" };
  return { quests: next, rewardId: quest.rewardId };
}
