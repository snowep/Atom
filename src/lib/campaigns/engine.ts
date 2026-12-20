import { action as applyGameAction, acceptQuest, begin, claimQuest, combatTurn, decide, enemyCatalog, interactWithNpc, npcCatalog, places, questDefinitions, startCombat } from "@/jianghu/engine";
import type { Item, NpcId, Place, QuestId, Save, SkillId } from "@/jianghu/engine";
import { resolveFreeActivity, type FreeActivity } from "@/jianghu/free-activities";
import { applyDialogueResult, resolveNpcDialogue, type DialogueContext } from "@/jianghu/narrative-registry";

export type CampaignAction =
  | { type: "travel"; place: Place }
  | { type: "gather"; item: Item }
  | { type: "cultivate" | "train" | "rest" }
  | { type: "begin-story"; storyId: string }
  | { type: "story-choice"; storyId: string; choiceId: string }
  | { type: "start-combat"; enemy: string }
  | { type: "combat-turn"; move: "attack" | "guard" | "flee" }
  | { type: "interact-npc"; npc: NpcId; interaction: "talk" | "rumor" }
  | { type: "dialogue"; npc: NpcId; context: DialogueContext }
  | FreeActivity
  | { type: "accept-quest"; questId: QuestId }
  | { type: "claim-quest"; questId: QuestId };

const dialogueTopics = ["greeting", "personal", "rumour", "quest", "faction", "history", "trade", "threat"] as const;
const dialogueIntents = ["ask", "persuade", "intimidate", "deceive", "offer", "accuse"] as const;
const skills: SkillId[] = ["swordsmanship", "unarmed", "footwork", "polearms", "staff", "herbalism", "cultivation", "perception", "social"];

function parseFreeActivity(input: Record<string, unknown>): FreeActivity | null {
  switch (input.type) {
    case "read":
      return input.subject === undefined || ["manual", "poem", "travelogue", "inscription"].includes(String(input.subject))
        ? { type: "read", ...(input.subject ? { subject: input.subject as "manual" | "poem" | "travelogue" | "inscription" } : {}) }
        : null;
    case "observe":
    case "pick-up":
    case "play-animal":
    case "hunt":
    case "fish":
    case "meditate":
    case "camp":
      return { type: input.type };
    case "practice":
      return input.skill === undefined || (typeof input.skill === "string" && skills.includes(input.skill as SkillId))
        ? { type: "practice", ...(input.skill ? { skill: input.skill as SkillId } : {}) }
        : null;
    case "follow-npc":
      return typeof input.npc === "string" && Object.hasOwn(npcCatalog, input.npc)
        ? { type: "follow-npc", npc: input.npc as NpcId }
        : null;
    default:
      return null;
  }
}

export function parseCampaignAction(value: unknown): CampaignAction | null {
  if (!value || typeof value !== "object" || !("type" in value)) return null;
  const input = value as Record<string, unknown>;
  switch (input.type) {
    case "travel":
      return typeof input.place === "string" && Object.hasOwn(places, input.place)
        ? { type: "travel", place: input.place as Place }
        : null;
    case "gather":
      return typeof input.item === "string" && ["herb", "spiritGrass", "ore", "wood", "healingPill", "qiPill"].includes(input.item)
        ? { type: "gather", item: input.item as Item }
        : null;
    case "cultivate":
    case "train":
    case "rest":
      return { type: input.type };
    case "begin-story":
      return typeof input.storyId === "string" && input.storyId.length <= 80
        ? { type: "begin-story", storyId: input.storyId }
        : null;
    case "story-choice":
      return typeof input.storyId === "string" && input.storyId.length <= 80 && typeof input.choiceId === "string" && input.choiceId.length <= 80
        ? { type: "story-choice", storyId: input.storyId, choiceId: input.choiceId }
        : null;
    case "start-combat":
      return typeof input.enemy === "string" && Object.hasOwn(enemyCatalog, input.enemy)
        ? { type: "start-combat", enemy: input.enemy }
        : null;
    case "combat-turn":
      return input.move === "attack" || input.move === "guard" || input.move === "flee"
        ? { type: "combat-turn", move: input.move }
        : null;
    case "interact-npc":
      return typeof input.npc === "string" && Object.hasOwn(npcCatalog, input.npc) && (input.interaction === "talk" || input.interaction === "rumor")
        ? { type: "interact-npc", npc: input.npc as NpcId, interaction: input.interaction }
        : null;
    case "dialogue": {
      if (typeof input.npc !== "string" || !Object.hasOwn(npcCatalog, input.npc) || !input.context || typeof input.context !== "object") return null;
      const context = input.context as Record<string, unknown>;
      if (!dialogueTopics.includes(context.topic as typeof dialogueTopics[number]) || !dialogueIntents.includes(context.intent as typeof dialogueIntents[number])) return null;
      if (context.fact !== undefined && (typeof context.fact !== "string" || context.fact.length > 100)) return null;
      return { type: "dialogue", npc: input.npc as NpcId, context: context as DialogueContext };
    }
    case "read":
    case "observe":
    case "pick-up":
    case "play-animal":
    case "hunt":
    case "fish":
    case "practice":
    case "meditate":
    case "camp":
    case "follow-npc":
      return parseFreeActivity(input) ?? null;
    case "accept-quest":
      return typeof input.questId === "string" && Object.hasOwn(questDefinitions, input.questId)
        ? { type: "accept-quest", questId: input.questId as QuestId }
        : null;
    case "claim-quest":
      return typeof input.questId === "string" && Object.hasOwn(questDefinitions, input.questId)
        ? { type: "claim-quest", questId: input.questId as QuestId }
        : null;
    default:
      return null;
  }
}

export type CampaignMemberTurn = {
  userId: string;
  role: "owner" | "player" | "spectator";
  turnOrder: number;
};

export type CampaignWorld = Pick<
  Save,
  | "place"
  | "day"
  | "hour"
  | "minute"
  | "worldEvents"
  | "eventKeys"
  | "territories"
  | "npcStates"
  | "factionStanding"
  | "flags"
  | "relations"
  | "progress"
  | "completed"
  | "journal"
  | "seed"
  | "combat"
>;

export function pickCampaignWorld(save: Save): CampaignWorld {
  return {
    place: save.place,
    day: save.day,
    hour: save.hour,
    minute: save.minute,
    worldEvents: save.worldEvents,
    eventKeys: save.eventKeys,
    territories: save.territories,
    eventKeys: save.eventKeys,
    npcStates: save.npcStates,
    factionStanding: save.factionStanding,
    flags: save.flags,
    relations: save.relations,
    progress: save.progress,
    completed: save.completed,
    journal: save.journal,
    seed: save.seed,
    combat: save.combat,
  };
}

export function mergeCampaignWorld(characterSave: Save, world: CampaignWorld): Save {
  return { ...characterSave, ...world };
}

export function mergeCampaignSave(characterSave: Save, worldSave: Save): Save {
  return mergeCampaignWorld(characterSave, pickCampaignWorld(worldSave));
}

export function runCampaignAction(save: Save, action: CampaignAction) {
  switch (action.type) {
    case "travel":
    case "gather":
    case "cultivate":
    case "train":
    case "rest":
      return applyGameAction(save, action);
    case "begin-story":
      return begin(save, action.storyId);
    case "story-choice":
      return decide(save, action.storyId, action.choiceId);
    case "start-combat":
      return startCombat(save, action.enemy);
    case "combat-turn":
      return combatTurn(save, action.move);
    case "interact-npc":
      return interactWithNpc(save, action.npc, action.interaction);
    case "dialogue": {
      const result = resolveNpcDialogue(save, action.npc, action.context);
      return { save: applyDialogueResult(save, action.npc, result), ok: result.ok, message: result.text, dialogue: result };
    }
    case "read":
    case "observe":
    case "pick-up":
    case "play-animal":
    case "hunt":
    case "fish":
    case "practice":
    case "meditate":
    case "camp":
    case "follow-npc":
      return resolveFreeActivity(save, action);
    case "accept-quest":
      return acceptQuest(save, action.questId);
    case "claim-quest":
      return claimQuest(save, action.questId);
  }
}

export function nextTurnUserId(
  members: CampaignMemberTurn[],
  currentUserId: string,
): string | null {
  const eligible = members
    .filter((member) => member.role !== "spectator")
    .sort((left, right) => left.turnOrder - right.turnOrder);
  if (eligible.length === 0) return null;
  const currentIndex = eligible.findIndex((member) => member.userId === currentUserId);
  return eligible[(currentIndex + 1 + eligible.length) % eligible.length].userId;
}

export function isMemberOnline(lastSeenAt: Date, now = Date.now()): boolean {
  return now - lastSeenAt.getTime() <= 30_000;
}
