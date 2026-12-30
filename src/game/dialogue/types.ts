export type IntentType =
  | "greet"
  | "farewell"
  | "ask_about_quest"
  | "accept_quest"
  | "decline_quest"
  | "ask_about_npc"
  | "ask_about_world"
  | "ask_about_faction"
  | "trade"
  | "gather_info"
  | "smalltalk"
  | "threaten"
  | "compliment"
  | "insult"
  | "ask_for_directions"
  | "unknown";

export type ConversationHistoryEntry = {
  playerInput: string;
  npcResponse: string;
  nodeId: string;
  intent: IntentType;
  confidence: number;
  resolvedTopic: string | null;
  createdAt: string;
};

export type DialogueQuestContext = {
  id: string;
  title: string;
  description: string;
  aliases: string[];
  status: "available" | "active" | "completed" | "locked";
  progress: number;
  goal: number;
};

export type DialogueLocationContext = {
  id: string;
  name: string;
  aliases: string[];
};

export type DialogueMemoryContext = {
  summary: string;
  eventType: string;
  knowledgeKind: "witnessed" | "rumor";
  clockHour: number;
};

export type DialogueContext = {
  /** Bounded memories already known by this specific NPC; never global world memories. */
  npcMemories?: DialogueMemoryContext[];
  worldClockHour?: number;
  npcId: string;
  npcName: string;
  npcProfession: string;
  playerName: string;
  locationId: string;
  locationName: string;
  availableQuests: DialogueQuestContext[];
  activeQuests: Array<{ id: string; title: string; progress: number; goal: number }>;
  npcActivity: string;
  recentEvents: Array<{ title: string; description: string }>;
  affinity: number;
  trust: number;
  factionName: string | null;
  knownLocations: DialogueLocationContext[];
};

export type DialogueEffect =
  | { type: "acceptQuest"; value: string }
  | { type: "completeQuest"; value: string }
  | { type: "changeAffinity"; value: number }
  | { type: "changeTrust"; value: number }
  | { type: "giveItem"; value: string; quantity?: number }
  | { type: "giveCurrency"; value: number }
  | { type: "startEncounter"; value?: string };

export type DialogueTurn = {
  playerInput: string;
  npcResponse: string;
  nodeId: string;
  intent: IntentType;
  confidence: number;
  resolvedTopic: string | null;
  effects: DialogueEffect[];
  effectsApplied: string[];
  conversationEnded: boolean;
};
