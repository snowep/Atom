import { and, eq } from "drizzle-orm";
import type { QuestObjective } from "@/game/quests/catalog";
import { getQuestDefinition } from "@/game/quests/catalog";
import { getDatabase } from "@/server/db";
import { characterQuests, characterWorldStates } from "@/server/db/schema";
import { grantExperienceTx } from "@/server/game/experience";

type GameDatabase = ReturnType<typeof getDatabase>;
type Tx = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

export type QuestProgressEvent =
  | { type: "gather"; resourceId: string; locationId: string; quantity: number }
  | { type: "defeat"; enemyId: string; quantity: number }
  | { type: "craft"; itemId: string; quantity: number };

function matchesObjective(objective: QuestObjective, event: QuestProgressEvent): boolean {
  if (objective.type !== event.type) return false;
  if (objective.type === "gather" && event.type === "gather") {
    return objective.resourceId === event.resourceId && objective.locationId === event.locationId;
  }
  if (objective.type === "defeat" && event.type === "defeat") return objective.enemyId === event.enemyId;
  if (objective.type === "craft" && event.type === "craft") return objective.itemId === event.itemId;
  return false;
}

export function advanceQuestProgressTx(tx: Tx, characterId: string, event: QuestProgressEvent, now: Date): string[] {
  const active = tx.select().from(characterQuests).where(and(
    eq(characterQuests.characterId, characterId), eq(characterQuests.status, "active"),
  )).all();
  const completed: string[] = [];
  for (const quest of active) {
    const definition = getQuestDefinition(quest.questId);
    if (!definition || !matchesObjective(definition.objective, event)) continue;
    const goal = definition.objective.quantity;
    const progress = Math.min(goal, quest.progress + event.quantity);
    const isComplete = progress >= goal;
    tx.update(characterQuests).set({
      progress,
      status: isComplete ? "completed" : "active",
      rewardClaimed: isComplete,
      completedAt: isComplete ? now : null,
      updatedAt: now,
    }).where(eq(characterQuests.id, quest.id)).run();
    if (isComplete && !quest.rewardClaimed) {
      const player = tx.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get();
      if (!player) throw new Error("Player world state is missing while granting a quest reward.");
      tx.update(characterWorldStates).set({
        currency: player.currency + definition.reward.currency, updatedAt: now,
      }).where(eq(characterWorldStates.characterId, characterId)).run();
      grantExperienceTx(tx, {
        characterId,
        eventId: "quest:" + quest.id + ":" + quest.acceptedAt.getTime(),
        amount: Math.max(10, definition.reward.currency),
        source: "quest:" + quest.questId,
      }, now);
      completed.push(quest.questId);
    }
  }
  return completed;
}

export function expireQuestDeadlines(characterId: string, clockHour: number, db: GameDatabase, now: Date): void {
  const active = db.select().from(characterQuests).where(and(
    eq(characterQuests.characterId, characterId), eq(characterQuests.status, "active"),
  )).all();
  for (const quest of active) {
    const definition = getQuestDefinition(quest.questId);
    const limit = definition?.failure?.timeLimitHours;
    if (limit === undefined || clockHour < quest.acceptedClockHour + limit) continue;
    db.update(characterQuests).set({
      status: "failed", failureReason: "deadline-expired", updatedAt: now,
    }).where(eq(characterQuests.id, quest.id)).run();
  }
}
