import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { EquipmentItemIdSchema } from "@/game/items/catalog";
import { processPlayerDialogue } from "@/game/dialogue/engine";
import type { ConversationHistoryEntry, DialogueContext, DialogueEffect, DialogueQuestContext, DialogueTurn } from "@/game/dialogue/types";
import { getQuestDefinition, QUEST_CATALOG } from "@/game/quests/catalog";
import { WORLD_ID } from "@/game/world/types";
import { getDatabase } from "@/server/db";
import {
  characterQuests,
  characterWorldStates,
  conversationTurns,
  worldEvents,
  worldFactions,
  worldMemories,
  worldNpcs,
  worlds,
} from "@/server/db/schema";
import {
  acceptQuestTx,
  addInventoryItemTx,
  getPlayerWorldSnapshot,
  PlayerWorldError,
  type GameTransaction,
  type PlayerWorldSnapshot,
} from "@/server/game/player-world";
import { startEncounter } from "@/server/game/encounters";
import { recordWorldEventTx } from "@/server/game/world/events";
import { runWorldAction } from "@/server/game/world";
import { adjustNpcRelationshipTx } from "@/server/game/relationships";
import { grantExperienceTx } from "@/server/game/experience";
import { validateEncounterStart } from "@/server/game/encounters";

type GameDatabase = ReturnType<typeof getDatabase>;

const QUEST_ALIASES: Record<string, string[]> = {
  "restock-herbs": ["wild herbs", "herb request", "herbal stock", "herbs for the shop"],
  "clear-bandit": ["bandit", "road bandit", "trouble on the road", "grove road", "harassing travelers", "road trouble"],
  "craft-salve": ["medicinal salve", "healing salve", "restorative salve"],
  "gather-spirit-bamboo": ["spirit bamboo", "bamboo for the workshop"],
  "craft-training-staff": ["training staff", "wooden staff", "staff for the journey"],
  "gather-mountain-ginseng": ["mountain ginseng", "ginseng roots", "azure peak herbs"],
  "craft-ginseng-salve": ["stronger salve", "ginseng salve"],
  "gather-iron-sand": ["iron sand", "jade river iron", "watch supplies"],
  "forge-spear": ["patrol spear", "river patrol spear"],
  "forge-shield": ["gate shield", "reinforced shield"],
  "forge-chain-shirt": ["chain shirt", "river guard armor"],
  "forge-ring-mail": ["ring mail", "caravan guard armor"],
  "forge-chain-mail": ["chain mail", "iron mantle"],
  "craft-shortbow": ["shortbow", "mountain bow"],
  "pack-travel-rations": ["travel rations", "caravan provisions"],
};

function loadConversationHistory(characterId: string, npcId: string, db: GameDatabase): ConversationHistoryEntry[] {
  return db.select().from(conversationTurns).where(and(
    eq(conversationTurns.characterId, characterId),
    eq(conversationTurns.npcId, npcId),
  )).orderBy(desc(conversationTurns.createdAt), desc(conversationTurns.id)).limit(12).all().reverse().map((turn) => ({
    playerInput: turn.playerInput,
    npcResponse: turn.npcResponse,
    nodeId: turn.nodeId,
    intent: turn.intent as ConversationHistoryEntry["intent"],
    confidence: turn.confidence,
    resolvedTopic: turn.resolvedTopic,
    createdAt: turn.createdAt.toISOString(),
  }));
}

function getQuestContexts(npcId: string): DialogueQuestContext[] {
  return Object.values(QUEST_CATALOG)
    .filter((definition) => definition.giverNpcId === npcId)
    .map((definition) => ({
      id: definition.id,
      title: definition.title,
      description: definition.description,
      aliases: QUEST_ALIASES[definition.id] ?? [],
      status: "available" as const,
      progress: 0,
      goal: definition.objective.quantity,
    }));
}

function readNpcMemorySummary(payload: string): string | null {
  let parsed: unknown;
  try { parsed = JSON.parse(payload) as unknown; }
  catch { return null; }
  if (typeof parsed !== "object" || parsed === null || !("summary" in parsed)) return null;
  const summary = parsed.summary;
  return typeof summary === "string" && summary.trim().length > 0
    ? summary.trim().slice(0, 240)
    : null;
}

function buildDialogueContext(
  snapshot: PlayerWorldSnapshot,
  npcId: string,
  db: GameDatabase,
  worldClockHour: number,
): DialogueContext {
  const npc = snapshot.npcs.find((entry) => entry.id === npcId);
  if (!npc) throw new PlayerWorldError("That person is not at your current location.", 404);

  const questRows = db.select().from(characterQuests)
    .where(eq(characterQuests.characterId, snapshot.player.characterId)).all();
  const questRowById = new Map(questRows.map((row) => [row.questId, row]));
  const availableQuests = getQuestContexts(npcId).map((quest): DialogueQuestContext => {
    const definition = getQuestDefinition(quest.id);
    const row = questRowById.get(quest.id);
    const prerequisitesComplete = definition?.prerequisites.every((prerequisite) =>
      questRowById.get(prerequisite)?.status === "completed",
    ) ?? true;
    const status: DialogueQuestContext["status"] = row?.status === "active"
      ? "active"
      : row?.status === "completed"
        ? "completed"
        : prerequisitesComplete ? "available" : "locked";
    return { ...quest, status, progress: row?.progress ?? 0 };
  });

  const npcMemoryRows = db.select({
    knowledgeKind: worldMemories.knowledgeKind,
    clockHour: worldMemories.clockHour,
    payload: worldMemories.payload,
    eventType: worldEvents.eventType,
  }).from(worldMemories)
    .innerJoin(worldEvents, eq(worldMemories.eventId, worldEvents.id))
    .where(and(
      eq(worldMemories.worldId, WORLD_ID),
      eq(worldMemories.npcId, npcId),
    ))
    .orderBy(desc(worldMemories.clockHour), desc(worldMemories.createdAt))
    .limit(60)
    .all();
  const npcMemories = npcMemoryRows.flatMap((memory) => {
    if (memory.knowledgeKind !== "witnessed" && memory.knowledgeKind !== "rumor") return [];
    const summary = readNpcMemorySummary(memory.payload);
    if (!summary) return [];
    return [{
      summary,
      eventType: memory.eventType,
      knowledgeKind: memory.knowledgeKind,
      clockHour: memory.clockHour,
    }];
  });

  const faction = npc.state.factionId
    ? db.select().from(worldFactions).where(eq(worldFactions.id, npc.state.factionId)).get()
    : undefined;

  return {
    npcMemories,
    worldClockHour,
    npcId,
    npcName: npc.name,
    npcProfession: npc.profession,
    playerName: snapshot.player.characterName,
    locationId: snapshot.player.locationId,
    locationName: snapshot.player.locationName,
    availableQuests,
    activeQuests: availableQuests
      .filter((quest) => quest.status === "active")
      .map((quest) => ({ id: quest.id, title: quest.title, progress: quest.progress, goal: quest.goal })),
    npcActivity: npc.activity,
    recentEvents: snapshot.recentEvents
      .filter((event) => event.locationId === snapshot.player.locationId)
      .slice(0, 8)
      .map((event) => ({ title: event.title, description: event.description })),
    affinity: npc.affinity,
    trust: npc.trust,
    factionName: faction?.name ?? null,
    knownLocations: snapshot.locations.map((location) => {
      const words = location.name.split(/\s+/u);
      return {
        id: location.id,
        name: location.name,
        aliases: [
          location.category,
          location.region,
          words.slice(-2).join(" "),
          words.slice(0, 2).join(" "),
        ],
      };
    }),
  };
}


function applyDialogueEffectsTx(
  tx: GameTransaction,
  characterId: string,
  npcId: string,
  effects: DialogueEffect[],
  gameDay: number,
  now: Date,
): { effectsApplied: string[]; startEncounter: boolean } {
  const effectsApplied: string[] = [];
  let affinityDelta = 1;
  let trustDelta = 1;
  let shouldStartEncounter = false;

  for (const effect of effects) {
    switch (effect.type) {
      case "acceptQuest": {
        const definition = getQuestDefinition(effect.value);
        if (!definition || definition.giverNpcId !== npcId) {
          throw new PlayerWorldError("That NPC cannot offer the requested quest.", 409);
        }
        const world = tx.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
        if (!world) throw new Error("The world state is missing while accepting a quest.");
        acceptQuestTx(tx, characterId, definition, world.clockHour + 1, now);
        effectsApplied.push("acceptQuest:" + definition.id);
        break;
      }
      case "completeQuest": {
        const definition = getQuestDefinition(effect.value);
        const quest = tx.select().from(characterQuests).where(and(
          eq(characterQuests.characterId, characterId),
          eq(characterQuests.questId, effect.value),
        )).get();
        if (!definition || !quest) throw new PlayerWorldError("The requested quest could not be found.", 404);
        if (quest.status === "completed") {
          effectsApplied.push("completeQuest:" + definition.id);
          break;
        }
        if (quest.status !== "active" || quest.progress < definition.objective.quantity) {
          throw new PlayerWorldError("The quest objective must be fulfilled before an NPC can confirm completion.", 409);
        }
        const player = tx.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get();
        if (!player) throw new Error("Player world state is missing while completing a quest.");
        tx.update(characterQuests).set({
          status: "completed",
          rewardClaimed: true,
          completedAt: now,
          updatedAt: now,
        }).where(eq(characterQuests.id, quest.id)).run();
        if (!quest.rewardClaimed) {
          tx.update(characterWorldStates).set({
            currency: player.currency + definition.reward.currency,
            updatedAt: now,
          }).where(eq(characterWorldStates.characterId, characterId)).run();
          grantExperienceTx(tx, {
            characterId,
            eventId: "quest:" + quest.id + ":" + quest.acceptedAt.getTime(),
            amount: Math.max(10, definition.reward.currency),
            source: "quest:" + quest.questId,
          }, now);
        }
        effectsApplied.push("completeQuest:" + definition.id);
        break;
      }
      case "changeAffinity":
        if (!Number.isSafeInteger(effect.value) || Math.abs(effect.value) > 100) {
          throw new PlayerWorldError("Dialogue affinity adjustment is invalid.");
        }
        affinityDelta += effect.value;
        effectsApplied.push("changeAffinity:" + effect.value);
        break;
      case "changeTrust":
        if (!Number.isSafeInteger(effect.value) || Math.abs(effect.value) > 100) {
          throw new PlayerWorldError("Dialogue trust adjustment is invalid.");
        }
        trustDelta += effect.value;
        effectsApplied.push("changeTrust:" + effect.value);
        break;
      case "giveItem": {
        const itemId = EquipmentItemIdSchema.parse(effect.value);
        const quantity = effect.quantity ?? 1;
        addInventoryItemTx(tx, characterId, itemId, quantity, now);
        effectsApplied.push("giveItem:" + itemId + ":" + quantity);
        break;
      }
      case "giveCurrency": {
        if (!Number.isSafeInteger(effect.value) || effect.value < 0 || effect.value > 1_000_000) {
          throw new PlayerWorldError("Dialogue currency adjustment is invalid.");
        }
        const player = tx.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get();
        if (!player) throw new Error("Player world state is missing while granting currency.");
        tx.update(characterWorldStates).set({
          currency: player.currency + effect.value,
          updatedAt: now,
        }).where(eq(characterWorldStates.characterId, characterId)).run();
        effectsApplied.push("giveCurrency:" + effect.value);
        break;
      }
      case "startEncounter":
        shouldStartEncounter = true;
        effectsApplied.push("startEncounter");
        break;
      default: {
        const exhaustive: never = effect;
        throw new Error("Unsupported dialogue effect: " + String(exhaustive));
      }
    }
  }

  adjustNpcRelationshipTx(tx, characterId, npcId, affinityDelta, trustDelta, gameDay, now);
  return { effectsApplied, startEncounter: shouldStartEncounter };
}

export function processFreeTextDialogue(
  characterId: string,
  npcId: string,
  playerInput: string,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): { reply: string; turn: DialogueTurn; snapshot: PlayerWorldSnapshot } {
  if (playerInput.trim().length === 0 || playerInput.length > 500) {
    throw new PlayerWorldError("Write a message between 1 and 500 characters.");
  }

  const snapshot = getPlayerWorldSnapshot(characterId, db, now);
  const npc = snapshot.npcs.find((entry) => entry.id === npcId);
  if (!npc) throw new PlayerWorldError("That person is not at your current location.", 404);

  const world = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!world) throw new Error("The local world could not be loaded.");
  const context = buildDialogueContext(snapshot, npcId, db, world.clockHour);
  const history = loadConversationHistory(characterId, npcId, db);
  const turn = processPlayerDialogue(playerInput.trim(), context, history, world.seed);

  const requestsEncounter = turn.effects.some((effect) => effect.type === "startEncounter");
  if (requestsEncounter) validateEncounterStart(characterId, db, now);

  let shouldStartEncounter = false;
  let effectsApplied: string[] = [];
  runWorldAction(1, (tx, worldRow) => {
    const currentNpc = tx.select().from(worldNpcs).where(and(
      eq(worldNpcs.id, npcId),
      eq(worldNpcs.worldId, worldRow.id),
    )).get();
    const playerState = tx.select().from(characterWorldStates)
      .where(eq(characterWorldStates.characterId, characterId)).get();
    if (!currentNpc || !playerState || currentNpc.locationId !== playerState.locationId) {
      throw new PlayerWorldError("That person is no longer at your current location.", 409);
    }

    const result = applyDialogueEffectsTx(
      tx, characterId, npcId, turn.effects, Math.floor(worldRow.clockHour / 24), now,
    );
    effectsApplied = result.effectsApplied;
    shouldStartEncounter = result.startEncounter;

    tx.insert(conversationTurns).values({
      id: randomUUID(),
      characterId,
      npcId,
      playerInput: turn.playerInput,
      npcResponse: turn.npcResponse,
      nodeId: turn.nodeId,
      intent: turn.intent,
      confidence: Math.max(0, Math.min(1, turn.confidence)),
      resolvedTopic: turn.resolvedTopic,
      createdAt: now,
    }).run();

    recordWorldEventTx(tx, {
      worldId: worldRow.id,
      locationId: playerState.locationId,
      eventType: "player-dialogue",
      title: "Conversation with " + currentNpc.name,
      description: turn.npcResponse,
      clockHour: worldRow.clockHour,
      actorNpcIds: [currentNpc.id],
      now,
    });
  }, db, now);

  if (shouldStartEncounter) startEncounter(characterId, db, undefined, now);
  const finalTurn: DialogueTurn = { ...turn, effectsApplied };
  return {
    reply: turn.npcResponse,
    turn: finalTurn,
    snapshot: getPlayerWorldSnapshot(characterId, db, now),
  };
}
