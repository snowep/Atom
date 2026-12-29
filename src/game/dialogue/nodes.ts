import type { DialogueContext, IntentType } from "./types";

export type DialogueCondition = {
  type: "questAvailable" | "questActive" | "questCompleted" | "questLocked" | "affinityMin" | "trustMin" | "affinityMax" | "location";
  value: string | number;
};

export type DialogueNode = {
  id: string;
  conditions?: DialogueCondition[];
  text: string;
  variations?: string[];
  effects?: import("./types").DialogueEffect[];
  followUps?: string[];
  continues: boolean;
};

export type NpcDialogueGraph = {
  npcId: string;
  fallbackNodeId: string;
  greetingNodeId: string;
  farewellNodeId: string;
  intentNodes: Partial<Record<IntentType, string[]>>;
  nodes: Record<string, DialogueNode>;
};

export function checkDialogueConditions(
  conditions: DialogueCondition[] | undefined,
  ctx: DialogueContext,
  resolvedTopic: string | null,
): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((condition) => {
    switch (condition.type) {
      case "questAvailable":
        return resolvedTopic === condition.value
          && ctx.availableQuests.some((quest) => quest.id === condition.value && quest.status === "available");
      case "questActive":
        return resolvedTopic === condition.value
          && ctx.availableQuests.some((quest) => quest.id === condition.value && quest.status === "active");
      case "questCompleted":
        return resolvedTopic === condition.value
          && ctx.availableQuests.some((quest) => quest.id === condition.value && quest.status === "completed");
      case "questLocked":
        return resolvedTopic === condition.value
          && ctx.availableQuests.some((quest) => quest.id === condition.value && quest.status === "locked");
      case "affinityMin":
        return ctx.affinity >= Number(condition.value);
      case "trustMin":
        return ctx.trust >= Number(condition.value);
      case "affinityMax":
        return ctx.affinity <= Number(condition.value);
      case "location":
        return ctx.locationId === condition.value;
      default:
        return false;
    }
  });
}

const COMMON_GRAPH: NpcDialogueGraph = {
  npcId: "*",
  fallbackNodeId: "fallback",
  greetingNodeId: "greet",
  farewellNodeId: "farewell",
  intentNodes: {
    greet: ["greet"], farewell: ["farewell"],
    ask_about_npc: ["about-self"], ask_about_world: ["local-news"],
    ask_about_faction: ["about-faction"], ask_for_directions: ["directions"],
    trade: ["trade-open"], gather_info: ["gather-info"], smalltalk: ["smalltalk"],
    compliment: ["react-compliment"], insult: ["react-insult"],
    threaten: ["react-threat"], decline_quest: ["decline-generic"],
  },
  nodes: {
    greet: { id: "greet", text: "Greetings, {playerName}. What brings you to {locationName}?", variations: ["Peace to you, {playerName}. What can I do for you?", "You have my attention, {playerName}. Speak freely."], continues: true },
    farewell: { id: "farewell", text: "Travel safely, {playerName}. May the road treat you kindly.", continues: false },
    "about-self": { id: "about-self", text: "{npcName} is a {npcProfession}. I have my duties here in {locationName}, same as anyone.", continues: true },
    "local-news": { id: "local-news", text: "There is always something moving through the Central Plains. {npcActivity}. Ask the locals who have been on the road if you need a more recent account.", continues: true },
    "about-faction": { id: "about-faction", text: "{npcName} speaks carefully about {factionName}. A faction is known by what it protects, not only by the banner it carries.", continues: true },
    directions: { id: "directions", text: "The routes from {locationName} are known to regular travelers. Ask me about a named place, or consult the connected routes before setting out.", continues: true },
    "trade-open": { id: "trade-open", text: "I do not keep a market stall. Try the merchants in Kaifeng or the traders at the Jade River Crossing.", continues: true },
    "gather-info": { id: "gather-info", text: "Resources depend on the land. The bamboo grove is known for medicinal plants, the river for iron sand, and Azure Peak for mountain roots.", continues: true },
    smalltalk: { id: "smalltalk", text: "The day is much as it should be. There is work to do, and the world does not wait.", variations: ["A quiet moment is rare in these parts. I will take it while it lasts.", "I have been well enough. How fares your journey?"], continues: true },
    "react-compliment": { id: "react-compliment", text: "You are generous to say so. Skill comes from practice, not praise.", effects: [{ type: "changeAffinity", value: 2 }], continues: true },
    "react-insult": { id: "react-insult", text: "Mind your words. I have no reason to tolerate disrespect.", effects: [{ type: "changeAffinity", value: -5 }, { type: "changeTrust", value: -3 }], continues: true },
    "react-threat": { id: "react-threat", conditions: [{ type: "affinityMax", value: 20 }], text: "Threats have consequences. Leave before this becomes more than a conversation.", effects: [{ type: "changeAffinity", value: -15 }, { type: "changeTrust", value: -10 }], continues: false },
    "decline-generic": { id: "decline-generic", text: "Very well. The offer stands if you change your mind.", effects: [{ type: "changeAffinity", value: -1 }], continues: true },
    fallback: { id: "fallback", text: "I am not sure I follow. Ask me about work, the local roads, or what is happening nearby.", continues: true },
  },
};

function buildCommonGraph(npcId: string, ctx: DialogueContext): NpcDialogueGraph {
  const nodes: Record<string, DialogueNode> = { ...COMMON_GRAPH.nodes };
  const offerIds: string[] = [];
  const statusIds: string[] = [];
  const lockedIds: string[] = [];
  const acceptIds: string[] = [];
  const activeAcceptIds: string[] = [];

  for (const quest of ctx.availableQuests) {
    const offerId = "quest-offer-" + quest.id;
    const statusId = "quest-status-" + quest.id;
    const lockedId = "quest-locked-" + quest.id;
    const acceptId = "accept-" + quest.id;
    const activeAcceptId = "already-active-" + quest.id;
    nodes[offerId] = { id: offerId, conditions: [{ type: "questAvailable", value: quest.id }], text: "{npcName} has a request: {questDescription} Will you take the task?", followUps: [acceptId, "decline-generic"], continues: true };
    nodes[statusId] = { id: statusId, conditions: [{ type: "questActive", value: quest.id }], text: "{npcName} reminds you about {questTitle}. Your progress is {questProgress} of {questGoal}.", continues: true };
    nodes[lockedId] = { id: lockedId, conditions: [{ type: "questLocked", value: quest.id }], text: "I cannot entrust that task to you yet. Complete the earlier requests first, then we can discuss {questTitle}.", continues: true };
    nodes[acceptId] = { id: acceptId, conditions: [{ type: "questAvailable", value: quest.id }], text: "Then it is settled. I will count on you to complete {questTitle}.", effects: [{ type: "acceptQuest", value: quest.id }], continues: false };
    nodes[activeAcceptId] = { id: activeAcceptId, conditions: [{ type: "questActive", value: quest.id }], text: "You have already taken {questTitle}. Finish the task before asking for another contract.", continues: true };
    offerIds.push(offerId); statusIds.push(statusId); lockedIds.push(lockedId);
    acceptIds.push(acceptId); activeAcceptIds.push(activeAcceptId);
  }

  return {
    ...COMMON_GRAPH,
    npcId,
    intentNodes: {
      ...COMMON_GRAPH.intentNodes,
      ask_about_quest: [...offerIds, ...statusIds, ...lockedIds],
      accept_quest: [...acceptIds, ...activeAcceptIds, ...lockedIds],
    },
    nodes,
  };
}

export function getGraphForNpc(npcId: string, ctx: DialogueContext, liXueGraph: NpcDialogueGraph): NpcDialogueGraph {
  const generatedGraph = buildCommonGraph(npcId, ctx);
  if (npcId !== liXueGraph.npcId) return generatedGraph;
  const generatedOffers = generatedGraph.intentNodes.ask_about_quest ?? [];
  const generatedAccepts = generatedGraph.intentNodes.accept_quest ?? [];
  const authoredOffers = liXueGraph.intentNodes.ask_about_quest ?? [];
  const authoredAccepts = liXueGraph.intentNodes.accept_quest ?? [];
  return {
    ...generatedGraph,
    ...liXueGraph,
    intentNodes: {
      ...generatedGraph.intentNodes,
      ...liXueGraph.intentNodes,
      ask_about_quest: [...authoredOffers, ...generatedOffers.filter((id) => !authoredOffers.includes(id))],
      accept_quest: [...authoredAccepts, ...generatedAccepts.filter((id) => !authoredAccepts.includes(id))],
    },
    nodes: { ...generatedGraph.nodes, ...liXueGraph.nodes },
  };
}
