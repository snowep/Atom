import { action as applyGameAction, begin, decide } from "@/jianghu/engine";
import type { Item, Place, Save } from "@/jianghu/engine";

export type CampaignAction =
  | { type: "travel"; place: Place }
  | { type: "gather"; item: Item }
  | { type: "cultivate" | "train" | "rest" }
  | { type: "begin-story"; storyId: string }
  | { type: "story-choice"; storyId: string; choiceId: string };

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

export function mergeCampaignSave(characterSave: Save, worldSave: Save): Save {
  return { ...characterSave, ...pickCampaignWorld(worldSave) };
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
