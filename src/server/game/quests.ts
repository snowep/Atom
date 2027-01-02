import { and, eq } from "drizzle-orm";
import type { QuestObjective } from "@/game/quests/catalog";
import { getQuestDefinition } from "@/game/quests/catalog";
import { EquipmentItemIdSchema, type EquipmentItemId } from "@/game/items/catalog";
import { getDatabase } from "@/server/db";
import { characterInventory, characterQuests, characterWorldStates } from "@/server/db/schema";
import { grantExperienceTx } from "@/server/game/experience";

type GameDatabase = ReturnType<typeof getDatabase>;
type Tx = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

const GATHER_REWARD_ITEMS: Record<string, EquipmentItemId> = {
  "wild-herb": "herb-bundle",
  "spirit-bamboo": "spirit-bamboo",
  "iron-sand": "iron-sand",
  "mountain-ginseng": "mountain-ginseng",
};

export class QuestTurnInError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuestTurnInError";
  }
}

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
      rewardClaimed: isComplete && definition.objective.type === "defeat" ? true : quest.rewardClaimed,
      completedAt: isComplete ? now : null,
      updatedAt: now,
    }).where(eq(characterQuests.id, quest.id)).run();
    if (isComplete && definition.objective.type === "defeat" && !quest.rewardClaimed) {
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


export function turnInQuestTx(tx: Tx, characterId: string, questId: string, now: Date): void {
  const quest = tx.select().from(characterQuests).where(and(
    eq(characterQuests.characterId, characterId), eq(characterQuests.questId, questId),
  )).get();
  const definition = getQuestDefinition(questId);
  if (!quest || !definition || quest.status !== "completed" || quest.rewardClaimed) {
    throw new QuestTurnInError("This quest is not awaiting a turn-in.");
  }

  let itemId: EquipmentItemId;
  if (definition.objective.type === "gather") {
    const mapped = GATHER_REWARD_ITEMS[definition.objective.resourceId];
    if (!mapped) throw new QuestTurnInError("This gathered material cannot be turned in.");
    itemId = mapped;
  } else if (definition.objective.type === "craft") {
    const parsedItemId = EquipmentItemIdSchema.safeParse(definition.objective.itemId);
    if (!parsedItemId.success) throw new QuestTurnInError("The quest output item is not recognized.");
    itemId = parsedItemId.data;
  } else {
    throw new QuestTurnInError("This quest does not require a material turn-in.");
  }

  const inventory = tx.select().from(characterInventory).where(and(
    eq(characterInventory.characterId, characterId), eq(characterInventory.itemId, itemId),
  )).get();
  if (!inventory || inventory.quantity < definition.objective.quantity) {
    throw new QuestTurnInError("Bring " + definition.objective.quantity + " " + itemId.replace(/-/g, " ") + " before turning in this quest.");
  }
  if (inventory.equippedSlot !== null) {
    throw new QuestTurnInError("Unequip the quest item before turning it in.");
  }

  if (inventory.quantity === definition.objective.quantity) {
    tx.delete(characterInventory).where(eq(characterInventory.id, inventory.id)).run();
  } else {
    tx.update(characterInventory).set({
      quantity: inventory.quantity - definition.objective.quantity,
      updatedAt: now,
    }).where(eq(characterInventory.id, inventory.id)).run();
  }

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
  tx.update(characterQuests).set({ rewardClaimed: true, updatedAt: now })
    .where(eq(characterQuests.id, quest.id)).run();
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
