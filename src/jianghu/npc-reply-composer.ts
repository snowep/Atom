import { npcCatalog, npcIdentityKnown, npcsAtLocation, places, type NpcId, type Save } from "./engine";
import { npcDialogueLines, npcNarrativeRegistry, resolveNpcDialogue } from "./narrative-registry";
import { getNpcConversationChoices, type ConversationChoiceId } from "./milestone-systems";
import { predictNpcIntent } from "./npc-intent-network";
import type { NpcMemoryContext } from "./npc-memory";

export const NPC_REPLY_MAX_LENGTH = 240;
export type NpcReplySuggestion = { id: string; message: string; choiceId?: ConversationChoiceId };
export type NpcReplyInterpretation =
  | { status: "matched"; choiceId: ConversationChoiceId }
  | { status: "ambiguous"; choiceIds: ConversationChoiceId[] }
  | { status: "locked"; choiceId: ConversationChoiceId; message: string }
  | { status: "unmatched"; message: string }
  | { status: "invalid"; message: string };
export type NpcFreeReply = { text: string; tone: "warm" | "neutral" | "guarded" };

const INTENT_PATTERNS: Array<[ConversationChoiceId, RegExp]> = [
  ["work", /\b(work|job|task|errand|hire|employment|paid work|what needs doing|need help|help me with|earn a little coin|earn some coin|earn money|extra pair of hands|lend a hand)\b/i],
  ["rumour", /\b(rumou?r|gossip|news|updates?|happenings|anything unusual|strange sight|did you hear|heard any|last seen|last route|whereabouts|footprints|red thread|recent events|latest news|local trouble)\b/i],
  ["faction", /\b(faction|sect|clan|house|alliance|organization|organisation|leader|members|affiliation|rivals|which group|what group|who do you serve|which banner|which order)\b/i],
  ["history", /\b(history|historical|origin|founding|ancient|long ago|old days|in the past|generations ago|earlier times|old story|legend|great conflict|war|battle)\b|\b(?:how did .{1,50} begin|who founded .{1,50}|when was .{1,50} established)\b/i],
  ["personal", /\b(yourself|about you|your past|your family|your childhood|where did you come from|where are you from|what brought you here|personal story|your story|your secret)\b/i],
  ["persuade", /\b(persuade|convince|will you agree|accept my request|make an exception|trust me|hear me out|reconsider|consider helping|consider my request|give me a chance)\b/i],
  ["insight", /\b(are you hiding|what are you afraid of|you seem troubled|you look troubled|what is troubling you|read your expression|is something wrong|not telling me|whole truth)\b/i],
  ["intimidate", /\b(threat|intimidat|force you|obey me|or else|you will regret|scare you|back down|consequences|stand down|test me|ask twice|make me repeat|you had better)\b/i],
];
function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();
}

const RECENT_EVENT_PATTERNS = [
  /\bwhat(?:'s|s| has| have| is| was| did| are)?\b.{0,90}\b(?:happen(?:s|ed|ing)?|go(?:ing)? on|went on|changed|change|new|news|trouble|unusual|incident|event|development|occur(?:red)?|take place|took place|talk(?:ing)?|whisper(?:ing)?)\b/i,
  /\b(?:anything|something|any news|any trouble|any recent events|any developments|any updates|has anything|did anything|have there been|has there been|have you heard)\b.{0,90}\b(?:happen(?:s|ed|ing)?|go(?:ing)? on|changed|new|news|trouble|unusual|incident|event|development|recent)\b/i,
  /\b(?:what(?:'s|s)?\s+(?:new|going on)|what(?:'s|s)?\s+(?:the\s+)?latest|latest news|recent events|recent developments)\b/i,
  /\b(?:any|some)\s+(?:new\s+|recent\s+)?(?:news|trouble|events|incidents|developments|updates?|rumou?rs?)\b/i,
  /\b(?:is|are|was|were)\s+there\b.{0,80}\b(?:trouble|news|incident|event|anything unusual)\b/i,
  /\bwhat\b.{0,70}\b(?:people|folk|everyone)\b.{0,50}\b(?:talk(?:ing)?|whisper(?:ing)?|gossip)\b/i,
  /\b(?:have you heard|did you hear)\b.{0,60}\b(?:anything|much|news|gossip|rumou?rs?)\b/i,
  /\banything new\b/i,
];

const RECENT_CONTEXT_PATTERN = /\b(?:here|around here|nearby|in (?:this|the) (?:village|town|area|place)|around (?:the )?(?:village|town|area)|in town|around town|these parts|this neck of the woods|our village|our town|around us|on (?:the )?(?:road|roads|path|paths|trail|trails)|lately|recently|recent|latest|updates?|these days|this week|last few days|past few days|while i was away|since i (?:left|was last here)|since last time|as of late)\b/i;

const EVERYDAY_CONVERSATION_PATTERNS = [
  /^(?:hi|hello|greetings|good morning|good afternoon|good evening|hey|well met)\b/i,
  /\b(?:life around here|people around here|how is life|what is life like|how do (?:people|folks) live here|how do (?:people|folks) live around here|what is daily life like|what's daily life like|what is this village like|what is this town like|what this place is like|what this village is like|what this town is like|what is it like living here|what are people like here|what is life like in (?:this|the) (?:village|town|area))\b/i,
  /\b(?:how is your day|how is their day|how are you|how is your day going|day going)\b/i,
  /\b(?:introduce yourself|introduce myself|let me introduce|my name is|call me)\b/i,
  /\b(?:thank you|thanks|much obliged|i appreciate|sorry|apologize|apologies|my mistake)\b/i,
  /\b(?:what is your name|your name|who are you|what do you do|your occupation|your profession|what is your work)\b/i,
  /\b(?:how is your work going|do you enjoy your work|what is your work like|is your work difficult|do you like your job)\b/i,
  /\b(?:where are we|what is this place|what this place is like|tell me about this place|describe this place|what kind of place|what is this place like)\b/i,
  /\b(?:herb|herbs|plant|plants|grow|grows|forage|gather)\b/i,
  /\b(?:where|which|what)\b.{0,60}\b(?:path|paths|road|route|trail|direction|way)\b|\b(?:which way|directions?)\b/i,
  /^(?:yes|no|perhaps|maybe|i agree|i understand|that makes sense)\b/i,
];

function isRecentEventQuestion(message: string, contextNames: readonly string[] = []): boolean {
  const hasLocalOrRecentContext = RECENT_CONTEXT_PATTERN.test(message)
    || contextNames.some((name) => {
      const normalizedName = normalize(name);
      return normalizedName.length > 2 && message.includes(normalizedName);
    });
  return hasLocalOrRecentContext && RECENT_EVENT_PATTERNS.some((pattern) => pattern.test(message));
}

const MEMORY_INQUIRY_PATTERN = /\b(?:do you remember|remember me|what do you remember about me|what did i (?:say|tell you)|what have i told you|what did we (?:discuss|talk about)|our last conversation|last time we spoke|what did i promise|what was my promise|what promises? did i make|what did i swear|what am i supposed to (?:do|bring|return))\b/i;

function composeNpcMemoryReply(
  message: string,
  memory: NpcMemoryContext | undefined,
  tone: NpcFreeReply["tone"],
): NpcFreeReply | undefined {
  if (!MEMORY_INQUIRY_PATTERN.test(message)) return undefined;

  const asksAboutPromises = /\b(?:what did i promise|what was my promise|what promises? did i make|what did i swear|what am i supposed to (?:do|bring|return))\b/i.test(message);
  if (asksAboutPromises) {
    const openPromises = memory?.promises.filter((promise) => promise.status === "open") ?? [];
    const latestPromise = openPromises.at(-1);
    return latestPromise
      ? { text: "“You promised: ‘" + latestPromise.statement + "’ I still regard that as an open commitment.”", tone }
      : { text: "“I have no outstanding promise from you recorded in this journey.”", tone };
  }

  const latest = memory?.conversations.at(-1);
  if (!latest) return { text: "“I do not recall an earlier conversation with you in this journey.”", tone };
  return {
    text: "“I remember our last exchange. You said: ‘" + latest.playerText + "’ I answered: ‘" + latest.npcText + "’.”",
    tone,
  };
}

function isQuestionLike(rawMessage: string, normalizedMessage: string): boolean {
  return /[?？]/.test(rawMessage)
    || /^\s*(?:who|what|when|where|why|how|which|is|are|am|do|does|did|can|could|would|will|has|have|was|were)\b/i.test(rawMessage)
    || /^\s*(?:please\s+)?(?:can|could|would|may|might)\s+you\b/i.test(normalizedMessage)
    || /^\s*(?:would you mind|may i ask|could i ask|do you know|have you heard|is there|are there|please tell me|tell me)\b/i.test(normalizedMessage)
    || /\b(?:who|what|when|where|why|how|which)\b.{0,90}\b(?:is|are|was|were|do|does|did|can|could|would|will|happen|happened)\b/i.test(normalizedMessage);
}
/**
 * Resolve a question about a named person only when the speaking NPC's authored
 * knowledge explicitly includes that person. This keeps free-text dialogue grounded.
 */
function resolveKnownPersonInquiry(
  npcId: NpcId,
  message: string,
  tone: NpcFreeReply["tone"],
): NpcFreeReply | undefined {
  if (!/\b(?:do you know|have you heard of|have you met|who is|tell me about|what do you know about|someone named|someone name|person named|person called)\b/.test(message)) {
    return undefined;
  }

  const person = Object.values(npcNarrativeRegistry).find((candidate) =>
    message.includes(normalize(candidate.canonicalName)),
  );
  if (!person) return undefined;

  const speakerProfile = npcNarrativeRegistry[npcId];
  const knowsPerson = speakerProfile.knowledge.some((fact) =>
    normalize(fact).includes(normalize(person.canonicalName)),
  );
  if (!knowsPerson) {
    return { text: `“${person.canonicalName}? I do not know that name.”`, tone };
  }

  if (npcId === "grandmother" && person.id === "lin") {
    return {
      text: "“Lin Zhaoyu? Of course. He is my grandson. He has been restless lately, though his heart is in the right place. Why do you ask?”",
      tone,
    };
  }
  if (npcId === "herbalist" && person.id === "lin") {
    return {
      text: "“Lin Zhaoyu? He has been my apprentice in the village’s herb craft. He is bright, though sometimes too eager to prove himself.”",
      tone,
    };
  }

  return {
    text: `“${person.canonicalName}? I know of ${person.canonicalName}, though I can only speak to what I have personally seen.”`,
    tone,
  };
}

function isNpcFamiliar(save: Save, npcId: NpcId, conversationTurns: number): boolean {
  const state = save.npcStates[npcId];
  const conversations = state.memories.filter((entry) => entry.startsWith("dialogue:")).length;
  const nameKnown = npcIdentityKnown(save, npcId, "name");
  const occupationKnown = npcIdentityKnown(save, npcId, "occupation");
  return (nameKnown && occupationKnown) || ((nameKnown || occupationKnown) && conversations >= 1) || (conversations >= 3 && state.trust >= 4) || conversationTurns >= 3;
}

/** First meetings stay broad; local opportunities become discoverable through familiarity. */
export function getNpcReplySuggestions(save: Save, npcId: NpcId, _search = "", _lastChoiceId?: ConversationChoiceId, lastNpcText = "", conversationTurns = 0): NpcReplySuggestion[] {
  void _search;
  if (getNpcConversationChoices(save, npcId).length === 0) return [];
  if (!isNpcFamiliar(save, npcId, conversationTurns)) return [
    { id: "introduce", message: "Introduce yourself" },
    { id: "local-life", message: "Ask about life around here" },
    { id: "day", message: "Ask how their day is going" },
  ];
  const profile = npcNarrativeRegistry[npcId];
  const nearbyPlaces = [save.place, ...places[save.place].links];
  const usefulPlantsNearby = nearbyPlaces.some((place) => places[place].resources.some((resource) => resource === "herb" || resource === "spiritGrass"));
  const knowsPlants = profile.knowledge.some((item) => /\b(herbs?|plants?|medicine|remed|forag)\b/i.test(item));
  const suggestions: NpcReplySuggestion[] = [];
  if (knowsPlants && usefulPlantsNearby) suggestions.push({ id: "nearby-plants", message: "Ask what grows along the nearby paths" });
  if (/\b(path|route|road|trail|travel|forest|mountain|river)\b/i.test(profile.knowledge.join(" "))) {
    suggestions.push({ id: "nearby-paths", message: "Ask about the paths people use" });
  }
  suggestions.push({ id: "local-changes", message: "Ask what has changed around here" });
  if (lastNpcText) {
    if (knowsPlants && /\b(plant|herb|root|leaf|medicine|bamboo)\b/i.test(lastNpcText)) suggestions.unshift({ id: "plant-follow-up", message: "Ask where those plants are usually found" });
    else if (/\b(path|route|road|trail)\b/i.test(lastNpcText)) suggestions.unshift({ id: "route-follow-up", message: "Ask them to explain the route" });
    else if (/\b(work|task|trouble|help)\b/i.test(lastNpcText)) suggestions.unshift({ id: "work-follow-up", message: "Ask what needs attention first" });
  }
  return suggestions.slice(0, 3);
}
export function interpretNpcReply(save: Save, npcId: NpcId, rawMessage: string): NpcReplyInterpretation {
  const message = rawMessage.trim();
  if (!message) return { status: "invalid", message: "Write a message before sending it." };
  if (message.length > NPC_REPLY_MAX_LENGTH) return { status: "invalid", message: "Keep the message to " + NPC_REPLY_MAX_LENGTH + " characters or fewer." };
  if (!npcsAtLocation(save).some((person) => person.id === npcId)) return { status: "invalid", message: "This person is not available for conversation here." };
  const normalized = normalize(message);
  if (MEMORY_INQUIRY_PATTERN.test(normalized)) return { status: "unmatched", message: "Open conversation." };
  if (npcId === "grandmother" && /\blin\b/.test(normalized) && /\b(where|went|gone|missing|last route|last seen|whereabouts|what happened|disappeared|vanished)\b/.test(normalized)) {
    return { status: "matched", choiceId: "rumour" };
  }
  // Recent local-event questions are an authored rumour topic, even when phrased
  // casually or with a polite preamble such as "asking nicely".
  const profile = npcNarrativeRegistry[npcId];
  const localContextNames = [profile.publicIdentity, profile.publicIdentity.split(/\s+/)[0], places[save.place].name];
  if (isRecentEventQuestion(normalized, localContextNames)) return { status: "matched", choiceId: "rumour" };
  // Greeting, place, routine and everyday knowledge questions are social dialogue,
  // not skill checks or quest choices. Keep them on the no-side-effect reply path.
  if (EVERYDAY_CONVERSATION_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return { status: "unmatched", message: "Open conversation." };
  }
  const matches = [...new Set(INTENT_PATTERNS.filter(([, pattern]) => pattern.test(normalized)).map(([choiceId]) => choiceId))];
  if (matches.length === 0) {
    const neuralIntent = predictNpcIntent(normalized);
    const questIntentIds: ConversationChoiceId[] = ["work", "rumour", "faction", "history", "personal", "persuade", "insight", "intimidate"];
    if (neuralIntent && neuralIntent.confidence >= 0.78 && questIntentIds.includes(neuralIntent.intent as ConversationChoiceId)) {
      const choiceId = neuralIntent.intent as ConversationChoiceId;
      const unlocked = getNpcConversationChoices(save, npcId).some((choice) => choice.id === choiceId);
      if (unlocked) return { status: "matched", choiceId };
    }
    return { status: "unmatched", message: "Open conversation." };
  }
  if (matches.length > 1) return { status: "ambiguous", choiceIds: matches };
  const choiceId = matches[0];
  if (!getNpcConversationChoices(save, npcId).some((choice) => choice.id === choiceId)) {
    return { status: "locked", choiceId, message: choiceId === "personal"
      ? "“That is not a story I share with someone I have only just met.”"
      : "“I would rather not discuss that with you.”" };
  }
  return { status: "matched", choiceId };
}

/** Ordinary conversation has no authoritative gameplay side effects. */
export function composeNpcFreeReply(save: Save, npcId: NpcId, rawMessage: string, suggestionId?: string, memoryContext?: NpcMemoryContext): NpcFreeReply {
  const message = normalize(rawMessage);
  const profile = npcNarrativeRegistry[npcId];
  const npc = npcCatalog[npcId];
  const relationship = save.npcStates[npcId].trust + save.npcStates[npcId].affinity;
  const tone: NpcFreeReply["tone"] = relationship >= 20 ? "warm" : relationship < -5 ? "guarded" : "neutral";
  const nameKnown = npcIdentityKnown(save, npcId, "name");
  const occupationKnown = npcIdentityKnown(save, npcId, "occupation");
  const currentPlace = places[save.place];
  const npcSpeaker = nameKnown ? profile.canonicalName : "The person";
  const memoryReply = composeNpcMemoryReply(message, memoryContext, tone);
  if (memoryReply) return memoryReply;
  const personInquiry = resolveKnownPersonInquiry(npcId, message, tone);
  if (personInquiry) return personInquiry;
  if (/^(?:goodbye|good bye|bye|farewell|see you|take care|until we meet again)[.! ]*$/i.test(rawMessage.trim())) {
    return { text: npcSpeaker + " inclines their head. “May your road be safe. Until we meet again.”", tone };
  }
  if (suggestionId === "plant-follow-up") return { text: "“Look for damp ground and healthy growth, but identify each leaf before gathering it. A familiar path is no guarantee that every plant is safe.”", tone };
  if (suggestionId === "route-follow-up") return { text: "“Tell me the landmark you are trying to reach. I would rather give you a useful direction than guess at your destination.”", tone };
  if (suggestionId === "work-follow-up") return { text: "“First tell me what you can manage: gathering, carrying, keeping watch, or speaking with someone. The right task depends on your skills.”", tone };
  if (suggestionId === "nearby-plants") return { text: "“Useful plants grow beyond the settled paths. Take only what you can identify, and leave enough for the next season.”", tone };
  if (suggestionId === "nearby-paths") return { text: "“There are paths between the nearby settlements, but the safest choice depends on your destination. Which landmark are you seeking?”", tone };
  if (suggestionId === "local-changes") {
    const answer = resolveNpcDialogue(save, npcId, { topic: "rumour", intent: "ask" });
    return { text: answer.text, tone: answer.tone === "hostile" ? "guarded" : answer.tone };
  }
  const localContextNames = [profile.publicIdentity, profile.publicIdentity.split(/\s+/)[0], currentPlace.name];
  if (isRecentEventQuestion(message, localContextNames)) {
    const answer = resolveNpcDialogue(save, npcId, { topic: "rumour", intent: "ask" });
    return {
      text: answer.text,
      tone: answer.tone === "hostile" ? "guarded" : answer.tone,
    };
  }
  if (/^(hi|hello|greetings|good morning|good afternoon|good evening|hey|well met)\b/.test(message)) {
    return { text: npcDialogueLines[npcId]?.greeting ?? "The person returns your greeting with a small nod. “What brings you here?”", tone };
  }
  if (/\b(introduce yourself|introduce myself|let me introduce)\b/.test(message)) return {
    text: npcSpeaker + " gives you a courteous nod. “Well met, " + save.name + ". What brings you to " + currentPlace.name + "?”", tone,
  };
  if (/\b(?:life around here|people around here|how is life|what is life like|how do (?:people|folks) live here|how do (?:people|folks) live around here|what is daily life like|what's daily life like|what is this village like|what is this town like|what is it like living here|what are people like here|what is life like in (?:this|the) (?:village|town|area))\b/.test(message)) {
    if (npcId === "grandmother") return {
      text: "“Willowbank is a riverside village. My family keeps the flood records and knows which paths stay passable when the river rises. The Mei family carries on the village's medicine line. Most days are spent tending households, gathering what the village needs, and helping neighbours when the river or the roads make life difficult. It is quiet work, but no one here manages alone.”",
      tone,
    };
    if (npcId === "herbalist") return {
      text: "“Life here is practical. My family has tended the village's medicine line for generations. I see to ordinary wounds and fevers, and keep remedies that cannot simply be bought in the market.”",
      tone,
    };
    if (npcId === "lin") return {
      text: "“It is a small riverside village. Grandmother keeps the old flood records, and Mei Qinglan taught me the herb paths. I would rather be out learning the trails than sitting indoors.”",
      tone,
    };
    return { text: currentPlace.description, tone };
  }
  if (/\b(how is your day|how their day is going|how are you|how is your day going|day going)\b/.test(message)) return {
    text: tone === "warm" ? "“A little better for having someone stop to speak. And how fares your road?”" : "“Busy enough. There is always something that needs doing.”", tone,
  };
  if (/\b(?:my name is|call me)\b/.test(message)) return {
    text: npcSpeaker + " listens, then gives a courteous nod. “A pleasure to meet you. What brings you through " + currentPlace.name + "?”", tone,
  };
  if (/\b(thank you|thanks|much obliged|i appreciate)\b/.test(message)) return {
    text: tone === "warm" ? "“You need not thank me for a simple kindness. We all depend on one another.”" : "“There is no need. I have done no more than answer you.”", tone,
  };
  if (/\b(sorry|apologize|apologies|my mistake)\b/.test(message)) return { text: npcSpeaker + " considers your apology. “An honest word is a reasonable place to begin.”", tone };
  if (/\b(what is your name|your name|who are you)\b/.test(message)) return {
    text: nameKnown ? "“I am " + profile.canonicalName + ". You have earned the courtesy of knowing that much.”"
      : npcSpeaker + " regards you for a moment. “Names carry weight. Let us learn a little about one another first.”", tone,
  };
  if (/\b(what do you do|your occupation|your profession|what is your work)\b/.test(message)) return {
    text: occupationKnown ? "“My work is " + npc.role.toLocaleLowerCase() + ". It keeps me close to this part of the Jianghu.”"
      : "“I have responsibilities here, as most people do. What matters is whether they are done well.”", tone,
  };
  if (/\b(where are we|what is this place|what this place is like|what is this place like|what is this town like|what is this village like|tell me about this place|describe this place|what kind of place)\b/.test(message)) return { text: currentPlace.description, tone };
  const nearbyPlaces = [save.place, ...currentPlace.links];
  const hasUsefulPlants = nearbyPlaces.some((place) => places[place].resources.some((resource) => resource === "herb" || resource === "spiritGrass"));
  const knowsPlants = profile.knowledge.some((item) => /\b(herbs?|plants?|medicine|remed|forag)\b/i.test(item));
  if (isQuestionLike(rawMessage, message) && /\b(herb|herbs|plant|plants|grow|grows|forage|gather)\b/.test(message) && knowsPlants) return {
    text: hasUsefulPlants ? "“There are useful plants beyond the settled paths. The ground and season matter; do not take anything you cannot identify.”"
      : "“A few useful plants grow in these parts, but this is not the easiest ground for finding them.”", tone,
  };
  if (/\b(path|paths|road|route|trail|direction|nearby)\b/.test(message)) return {
    text: "“The safest way depends on where you mean to go. Tell me the place or landmark, and I will tell you what I know.”", tone,
  };
  if (/^(?:yes|no|perhaps|maybe|i agree|i understand|that makes sense)$/.test(message)) return {
    text: npcSpeaker + " acknowledges your answer. “Then we understand one another, at least for now.”", tone,
  };
  const everydayIntent = predictNpcIntent(rawMessage);
  if (everydayIntent && everydayIntent.confidence >= 0.78) {
    if (everydayIntent.intent === "apology") return { text: npcSpeaker + " considers your apology. “An honest word is a reasonable place to begin.”", tone };
    if (everydayIntent.intent === "farewell") return { text: npcSpeaker + " inclines their head. “May your road be safe. Until we meet again.”", tone };
    if (everydayIntent.intent === "help") return { text: "“Tell me what troubles you, and I will offer what guidance I can.”", tone };
    if (everydayIntent.intent === "gratitude") return { text: tone === "warm" ? "“You need not thank me for a simple kindness. We all depend on one another.”" : "“There is no need. I have done no more than answer you.”", tone };
    if (everydayIntent.intent === "agreement") return { text: npcSpeaker + " acknowledges your agreement. “Then we understand one another, at least for now.”", tone };
    if (everydayIntent.intent === "disagreement") return { text: npcSpeaker + " listens to your objection. “Then tell me where our views differ.”", tone };
  }
  if (isQuestionLike(rawMessage, message)) return {
    text: npcSpeaker + " considers the question. “I can speak only to what I know. Which person, place, or event do you mean?”", tone,
  };
  return { text: npcSpeaker + " listens without interrupting. “I hear you. What would you like to know?”", tone };
}
