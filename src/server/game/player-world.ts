import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { EquipmentItemIdSchema, EQUIPMENT_CATALOG, type EquipmentItemId } from "@/game/items/catalog";
import { WorldLocationStateSchema, WORLD_ID, type WorldSnapshot } from "@/game/world/types";
import { QUEST_CATALOG, getQuestDefinition, type QuestDefinition } from "@/game/quests/catalog";
import { getDatabase } from "@/server/db";
import { characterInventory, characterNpcRelationships, characterQuests, characterWorldStates, worldLocations, worldNpcs, worldResources } from "@/server/db/schema";
import { loadCharacter } from "@/server/game/characters";
import { getCharacterInventory, type CharacterInventoryView } from "@/server/game/inventory";
import { recordWorldEventTx } from "@/server/game/world/events";
import { getWorldSnapshot, runWorldAction } from "@/server/game/world";
import { advanceQuestProgressTx, expireQuestDeadlines } from "@/server/game/quests";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

export const PlayerWorldCharacterIdSchema = z.string().uuid();
export const PlayerWorldLocationIdSchema = z.string().min(1).max(80);
export const PlayerWorldResourceIdSchema = z.enum(["wild-herb", "spirit-bamboo", "iron-sand", "mountain-ginseng"]);
export const PlayerWorldNpcIdSchema = z.enum(["npc-li-xue", "npc-chen-wei", "npc-old-du", "npc-shen-rui"]);
const RESOURCE_ITEMS: Record<z.infer<typeof PlayerWorldResourceIdSchema>, EquipmentItemId> = {
  "wild-herb": "herb-bundle",
  "spirit-bamboo": "spirit-bamboo",
  "iron-sand": "iron-sand",
  "mountain-ginseng": "mountain-ginseng",
};

export class PlayerWorldError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "PlayerWorldError";
  }
}

type DialogueOption = { id: string; label: string };
type QuestView = {
  id: string; version: number; title: string; description: string; status: "active" | "completed" | "failed";
  progress: number; goal: number; rewardCurrency: number; giverNpcId: string; objectiveType: string; failureReason: string | null;
};
export type PlayerWorldSnapshot = {
  world: WorldSnapshot["world"];
  player: { characterId: string; characterName: string; locationId: string; locationName: string; currency: number };
  locations: Array<WorldSnapshot["locations"][number] & { connected: boolean }>;
  npcs: Array<WorldSnapshot["npcs"][number] & { affinity: number; trust: number; dialogueOptions: DialogueOption[] }>;
  quests: QuestView[];
  inventory: CharacterInventoryView;
  recentEvents: WorldSnapshot["events"];
};

function ensureCharacter(characterId: string, db: GameDatabase) {
  const character = loadCharacter(characterId, db);
  if (!character) throw new PlayerWorldError("Character was not found.", 404);
  return character;
}

function ensurePlayerWorldState(characterId: string, db: GameDatabase, now = new Date()) {
  ensureCharacter(characterId, db);
  let state = db.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get();
  if (!state) {
    db.insert(characterWorldStates).values({
      characterId, worldId: WORLD_ID, locationId: "loc-kaifeng", currency: 50, createdAt: now, updatedAt: now,
    }).onConflictDoNothing().run();
    state = db.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get();
  }
  if (!state) throw new Error("Player world state could not be initialized.");
  return state;
}

function dialogueOptionsFor(npcId: string, quests: Array<typeof characterQuests.$inferSelect>): DialogueOption[] {
  if (npcId === QUEST_CATALOG["restock-herbs"].giverNpcId) {
    const statusOf = (questId: string) => quests.find((quest) => quest.questId === questId)?.status ?? null;
    const herbStatus = statusOf("restock-herbs");
    if (!herbStatus || herbStatus === "failed") return [{ id: QUEST_CATALOG["restock-herbs"].acceptanceChoiceId, label: "Ask about work" }];
    if (herbStatus === "active") return [{ id: "ask-quest-status", label: "Ask about the herb request" }];
    const options: DialogueOption[] = [];
    const banditStatus = statusOf("clear-bandit");
    if (!banditStatus || banditStatus === "failed") options.push({ id: QUEST_CATALOG["clear-bandit"].acceptanceChoiceId, label: "Ask about the bandit problem" });
    else if (banditStatus === "active") options.push({ id: "ask-bandit-status", label: "Ask about the bandit contract" });
    const salveStatus = statusOf("craft-salve");
    if (!salveStatus || salveStatus === "failed") options.push({ id: QUEST_CATALOG["craft-salve"].acceptanceChoiceId, label: "Ask about the salve recipe" });
    else if (salveStatus === "active") options.push({ id: "ask-salve-status", label: "Ask about the salve request" });
    return options.length ? options : [{ id: "thank-herbalist", label: "Thank Li Xue" }];
  }
  if (npcId === "npc-chen-wei") return [{ id: "ask-about-roads", label: "Ask about the roads" }];
  if (npcId === "npc-old-du") return [{ id: "ask-for-rumors", label: "Ask for local rumors" }];
  if (npcId === "npc-shen-rui") return [{ id: "ask-about-training", label: "Ask about training" }];
  return [];
}

function acceptQuestTx(
  tx: GameTransaction, characterId: string, definition: QuestDefinition, clockHour: number, now: Date,
): void {
  const rows = tx.select().from(characterQuests).where(eq(characterQuests.characterId, characterId)).all();
  for (const prerequisite of definition.prerequisites) {
    if (rows.find((quest) => quest.questId === prerequisite)?.status !== "completed") {
      throw new PlayerWorldError("Complete the prerequisite quest first: " + (getQuestDefinition(prerequisite)?.title ?? prerequisite) + ".", 409);
    }
  }
  const existing = rows.find((quest) => quest.questId === definition.id);
  if (existing && existing.status !== "failed") throw new PlayerWorldError("This quest is already active or completed.", 409);
  if (existing) {
    tx.update(characterQuests).set({
      status: "active", progress: 0, definitionVersion: definition.version,
      acceptedClockHour: clockHour, objectiveState: "{}", failureReason: null,
      rewardClaimed: false, acceptedAt: now, completedAt: null, updatedAt: now,
    }).where(eq(characterQuests.id, existing.id)).run();
  } else {
    tx.insert(characterQuests).values({
      id: randomUUID(), characterId, questId: definition.id, status: "active", progress: 0,
      definitionVersion: definition.version, acceptedClockHour: clockHour, objectiveState: "{}",
      failureReason: null, rewardClaimed: false, acceptedAt: now, completedAt: null, updatedAt: now,
    }).run();
  }
}

function addInventoryItemTx(tx: GameTransaction, characterId: string, itemId: EquipmentItemId, quantity: number, now: Date) {
  const validItemId = EquipmentItemIdSchema.parse(itemId);
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 9999) throw new PlayerWorldError("Gathered quantity is invalid.");
  const definition = EQUIPMENT_CATALOG[validItemId];
  const existing = tx.select().from(characterInventory).where(and(
    eq(characterInventory.characterId, characterId), eq(characterInventory.itemId, validItemId),
  )).get();
  if (existing) {
    if (!definition.stackable) throw new PlayerWorldError("This item cannot be stacked.");
    const next = existing.quantity + quantity;
    if (next > 9999) throw new PlayerWorldError("Inventory stack limit reached.");
    tx.update(characterInventory).set({ quantity: next, updatedAt: now }).where(eq(characterInventory.id, existing.id)).run();
  } else {
    tx.insert(characterInventory).values({
      id: randomUUID(), characterId, itemId: validItemId, quantity, equippedSlot: null, createdAt: now, updatedAt: now,
    }).run();
  }
}

function toQuestView(row: typeof characterQuests.$inferSelect): QuestView {
  const definition = getQuestDefinition(row.questId);
  return {
    id: row.questId, version: definition?.version ?? 1,
    title: definition?.title ?? row.questId,
    description: definition?.description ?? "This quest definition is not available in this game version.",
    status: row.status as QuestView["status"], progress: row.progress,
    goal: definition?.objective.quantity ?? row.progress,
    rewardCurrency: definition?.reward.currency ?? 0, giverNpcId: definition?.giverNpcId ?? "",
    objectiveType: definition?.objective.type ?? "unknown", failureReason: row.failureReason,
  };
}

export function getPlayerWorldSnapshot(characterId: string, db: GameDatabase = getDatabase(), now = new Date()): PlayerWorldSnapshot {
  const character = ensureCharacter(characterId, db);
  const world = getWorldSnapshot(db, now);
  const player = ensurePlayerWorldState(characterId, db, now);
  expireQuestDeadlines(characterId, world.world.clockHour, db, now);
  const current = world.locations.find((location) => location.id === player.locationId);
  if (!current) throw new Error("Player location is not present in the active world.");
  const questRows = db.select().from(characterQuests).where(eq(characterQuests.characterId, characterId)).all();
  const relationships = db.select().from(characterNpcRelationships).where(eq(characterNpcRelationships.characterId, characterId)).all();
  const relationshipByNpc = new Map(relationships.map((entry) => [entry.npcId, entry]));
  return {
    world: world.world,
    player: { characterId, characterName: character.name, locationId: player.locationId, locationName: current.name, currency: player.currency },
    locations: world.locations.map((location) => ({ ...location, connected: current.state.connections.includes(location.id) })),
    npcs: world.npcs.filter((npc) => npc.locationId === player.locationId).map((npc) => {
      const relation = relationshipByNpc.get(npc.id);
      return { ...npc, affinity: relation?.affinity ?? 0, trust: relation?.trust ?? 0, dialogueOptions: dialogueOptionsFor(npc.id, questRows) };
    }),
    quests: questRows.map(toQuestView),
    inventory: getCharacterInventory(characterId, db),
    recentEvents: world.events.slice(0, 8),
  };
}

export function travelPlayer(characterId: string, destinationId: string, db: GameDatabase = getDatabase(), now = new Date()): PlayerWorldSnapshot {
  const player = ensurePlayerWorldState(characterId, db, now);
  PlayerWorldLocationIdSchema.parse(destinationId);
  const character = ensureCharacter(characterId, db);
  runWorldAction(2, (tx, world) => {
    const current = tx.select().from(worldLocations).where(eq(worldLocations.id, player.locationId)).get();
    const destination = tx.select().from(worldLocations).where(and(
      eq(worldLocations.id, destinationId), eq(worldLocations.worldId, world.id),
    )).get();
    if (!current || !destination) throw new PlayerWorldError("Travel destination was not found.", 404);
    const state = WorldLocationStateSchema.parse(JSON.parse(current.payload) as unknown);
    if (!state.connections.includes(destinationId)) throw new PlayerWorldError("That location is not connected to your current route.", 409);
    tx.update(characterWorldStates).set({ locationId: destinationId, updatedAt: now })
      .where(eq(characterWorldStates.characterId, characterId)).run();
    recordWorldEventTx(tx, {
      worldId: world.id, locationId: destinationId, eventType: "player-travel",
      title: "A traveler arrives in " + destination.name,
      description: character.name + " arrives from " + current.name + ".",
      clockHour: world.clockHour, now,
    });
  }, db, now);
  return getPlayerWorldSnapshot(characterId, db, now);
}

export function gatherPlayerResource(
  characterId: string, resourceId: z.infer<typeof PlayerWorldResourceIdSchema>, quantity = 1,
  db: GameDatabase = getDatabase(), now = new Date(),
): PlayerWorldSnapshot {
  PlayerWorldResourceIdSchema.parse(resourceId);
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 5) throw new PlayerWorldError("Gather between one and five units per action.");
  const player = ensurePlayerWorldState(characterId, db, now);
  runWorldAction(1, (tx, world) => {
    const resource = tx.select().from(worldResources).where(and(
      eq(worldResources.worldId, world.id), eq(worldResources.locationId, player.locationId),
      eq(worldResources.resourceId, resourceId),
    )).get();
    if (!resource) throw new PlayerWorldError("That resource is not available at this location.", 404);
    if (resource.quantity < quantity) throw new PlayerWorldError("Only " + resource.quantity + " units remain at this node.", 409);
    tx.update(worldResources).set({ quantity: resource.quantity - quantity, updatedAt: now }).where(eq(worldResources.id, resource.id)).run();
    addInventoryItemTx(tx, characterId, RESOURCE_ITEMS[resourceId], quantity, now);
    const activeQuests = tx.select().from(characterQuests).where(and(
      eq(characterQuests.characterId, characterId), eq(characterQuests.status, "active"),
    )).all();
    for (const quest of activeQuests) {
      const definition = getQuestDefinition(quest.questId);
      const objective = definition?.objective;
      if (objective?.type === "gather" && objective.resourceId === resourceId && objective.locationId === player.locationId) {
        const progress = Math.min(objective.quantity, quest.progress + quantity);
        const completed = progress >= objective.quantity;
        tx.update(characterQuests).set({
          progress, status: completed ? "completed" : "active", rewardClaimed: completed,
          completedAt: completed ? now : null, updatedAt: now,
        }).where(eq(characterQuests.id, quest.id)).run();
        if (completed) tx.update(characterWorldStates).set({ currency: player.currency + (definition?.reward.currency ?? 0), updatedAt: now })
          .where(eq(characterWorldStates.characterId, characterId)).run();
      }
    }
    recordWorldEventTx(tx, {
      worldId: world.id, locationId: player.locationId, eventType: "player-gather",
      title: "Materials gathered", description: "The traveler gathered " + quantity + " " + resourceId.replace(/-/g, " ") + ".",
      clockHour: world.clockHour, now,
    });
  }, db, now);
  return getPlayerWorldSnapshot(characterId, db, now);
}

export function interactWithNpc(
  characterId: string, npcId: string, choiceId: string, db: GameDatabase = getDatabase(), now = new Date(),
): { reply: string; snapshot: PlayerWorldSnapshot } {
  PlayerWorldNpcIdSchema.parse(npcId);
  getPlayerWorldSnapshot(characterId, db, now);
  const player = ensurePlayerWorldState(characterId, db, now);
  let reply = "";
  runWorldAction(1, (tx, world) => {
    const npc = tx.select().from(worldNpcs).where(and(eq(worldNpcs.id, npcId), eq(worldNpcs.worldId, world.id))).get();
    if (!npc || npc.locationId !== player.locationId) throw new PlayerWorldError("That person is not at your current location.", 404);
    const questRows = tx.select().from(characterQuests).where(eq(characterQuests.characterId, characterId)).all();
    const options = dialogueOptionsFor(npcId, questRows);
    if (!options.some((option) => option.id === choiceId)) throw new PlayerWorldError("That dialogue choice is not available.", 409);

    const offeredQuest = Object.values(QUEST_CATALOG).find((definition) => definition.giverNpcId === npcId && definition.acceptanceChoiceId === choiceId);
    if (offeredQuest) {
      acceptQuestTx(tx, characterId, offeredQuest, world.clockHour + 1, now);
      reply = offeredQuest.acceptanceReply;
    } else if (npcId === QUEST_CATALOG["restock-herbs"].giverNpcId && choiceId.startsWith("ask-") && choiceId.endsWith("-status")) {
      const questId = choiceId === "ask-quest-status" ? "restock-herbs" : choiceId === "ask-bandit-status" ? "clear-bandit" : "craft-salve";
      const quest = questRows.find((entry) => entry.questId === questId);
      const definition = getQuestDefinition(questId);
      if (!quest || !definition) throw new PlayerWorldError("Quest status could not be found.", 404);
      reply = definition.progressReply
        .replace("{progress}", String(quest.progress))
        .replace("{goal}", String(definition.objective.quantity));
    } else if (npcId === QUEST_CATALOG["restock-herbs"].giverNpcId) {
      reply = QUEST_CATALOG["restock-herbs"].completionReply;
    } else if (npcId === "npc-chen-wei") reply = "Chen Wei points out the road to the Jade River Crossing and warns you to stay alert beyond the city walls.";
    else if (npcId === "npc-old-du") reply = "Old Du says travelers have reported unusual movement near the bamboo grove after dusk.";
    else reply = "Shen Rui studies your stance and suggests steady practice before attempting the mountain path.";

    const relation = tx.select().from(characterNpcRelationships).where(and(
      eq(characterNpcRelationships.characterId, characterId), eq(characterNpcRelationships.npcId, npcId),
    )).get();
    if (relation) tx.update(characterNpcRelationships).set({
      affinity: Math.min(100, relation.affinity + 1), trust: Math.min(100, relation.trust + 1), updatedAt: now,
    }).where(eq(characterNpcRelationships.id, relation.id)).run();
    else tx.insert(characterNpcRelationships).values({
      id: randomUUID(), characterId, npcId, affinity: 1, trust: 1, updatedAt: now,
    }).run();

    recordWorldEventTx(tx, {
      worldId: world.id, locationId: player.locationId, eventType: "player-dialogue",
      title: "Conversation with " + npc.name, description: reply, clockHour: world.clockHour,
      actorNpcIds: [npc.id], now,
    });
  }, db, now);
  return { reply, snapshot: getPlayerWorldSnapshot(characterId, db, now) };
}

