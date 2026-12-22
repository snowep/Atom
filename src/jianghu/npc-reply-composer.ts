import { getNpcConversationChoices, type ConversationChoiceId } from "./milestone-systems";
import type { NpcId, Save } from "./engine";

export const NPC_REPLY_MAX_LENGTH = 240;

export type NpcReplySuggestion = {
  id: string;
  choiceId: ConversationChoiceId;
  category: string;
  message: string;
};

const REPLY_LIBRARY: Record<ConversationChoiceId, { category: string; messages: readonly string[] }> = {
  work: {
    category: "Work and requests",
    messages: [
      "Do you have any work that needs doing?",
      "What trouble are you trying to solve?",
      "Is there a task I can take on?",
      "Who else is involved in this request?",
    ],
  },
  rumour: {
    category: "Local rumours",
    messages: [
      "Have you heard any recent rumours?",
      "What are people whispering about?",
      "Has anything unusual happened nearby?",
      "Who have you heard this from?",
    ],
  },
  faction: {
    category: "Faction ties",
    messages: [
      "Which sect or faction do you serve?",
      "Who leads your faction?",
      "What does your faction want in this region?",
      "How are the local factions getting along?",
    ],
  },
  history: {
    category: "Local history",
    messages: [
      "Tell me the history of this place.",
      "What happened here long ago?",
      "Are there any old legends about this region?",
      "Has this place endured a great conflict?",
    ],
  },
  personal: {
    category: "Personal story",
    messages: [
      "Would you tell me about your past?",
      "Where did you come from?",
      "What brought you to this life?",
      "Is there something you have never told anyone?",
    ],
  },
  persuade: {
    category: "Persuasion",
    messages: [
      "Hear me out before you decide.",
      "Could you reconsider my request?",
      "I believe we can reach an agreement.",
      "Give me a chance to prove my intentions.",
    ],
  },
  insight: {
    category: "Read the situation",
    messages: [
      "You seem troubled. What is bothering you?",
      "I sense you are holding something back.",
      "What do your words leave unsaid?",
      "Is there something here that you fear?",
    ],
  },
  intimidate: {
    category: "Intimidation",
    messages: [
      "You should reconsider your position.",
      "Do not mistake my patience for weakness.",
      "Step aside, or there will be consequences.",
      "I will not ask a third time.",
    ],
  },
};

const FOLLOW_UP_LIBRARY: Partial<Record<ConversationChoiceId, readonly string[]>> = {
  work: [
    "What would the first step be?",
    "Who benefits if I complete this?",
    "What dangers should I expect?",
  ],
  rumour: [
    "Where did this happen?",
    "When was this last seen?",
    "How reliable is that account?",
  ],
  faction: [
    "Who are your faction's rivals?",
    "What does your faction demand of its members?",
    "How much influence do they hold here?",
  ],
  history: [
    "Who witnessed those events?",
    "What remains from that era?",
    "Does that history still affect the village?",
  ],
  personal: [
    "Do you miss the place you came from?",
    "What changed your path?",
    "Is that why you are here now?",
  ],
  persuade: [
    "What would convince you?",
    "Which concern should I address first?",
    "What terms would you accept?",
  ],
  insight: [
    "What are you afraid will happen?",
    "Is that the whole truth?",
    "What are you not saying?",
  ],
  intimidate: [
    "Will you stand down?",
    "Do you understand the consequences?",
    "Are you willing to test me?",
  ],
};

const CONTEXTUAL_FOLLOW_UPS: Array<{
  topic: ConversationChoiceId;
  pattern: RegExp;
  messages: readonly string[];
}> = [
  { topic: "work", pattern: /\b(reward|coin|payment|pay|danger|bandit|raider|ambush|attack)\b/i, messages: ["What reward can you offer for this work?", "How dangerous is the situation?", "Where were the troublemakers last seen?"] },
  { topic: "rumour", pattern: /\b(forest|bamboo|grove|mountain|river|mine|shrine|trail|road)\b/i, messages: ["Can you show me the place on the map?", "Which route leads there?", "How far is it from here?"] },
  { topic: "rumour", pattern: /\b(stranger|traveller|traveler|merchant|scout|witness|person)\b/i, messages: ["Can you describe that person?", "Who else has seen them?", "Do you know where they went?"] },
  { topic: "faction", pattern: /\b(leader|master|abbess|elder|lord|chief|commander)\b/i, messages: ["Who answers to that leader?", "How is authority passed down?", "Who holds the real influence?"] },
  { topic: "history", pattern: /\b(ruin|temple|shrine|battle|war|ancient|founding|dynasty|tomb)\b/i, messages: ["Are there records I can examine?", "What remains of that place today?", "Who still remembers those events?"] },
  { topic: "personal", pattern: /\b(family|father|mother|sister|brother|home|childhood|teacher)\b/i, messages: ["Are they still alive?", "Do you still keep in contact?", "What happened to them?"] },
];
export type NpcReplyInterpretation =
  | { status: "matched"; choiceId: ConversationChoiceId }
  | { status: "ambiguous"; choiceIds: ConversationChoiceId[] }
  | { status: "locked"; choiceId: ConversationChoiceId; message: string }
  | { status: "unmatched"; message: string }
  | { status: "invalid"; message: string };

// Free text is routed only to authored topics; no model-generated NPC dialogue or world actions are used.
const INTENT_PATTERNS: Array<[ConversationChoiceId, RegExp]> = [
  ["work", /\b(work|job|task|request|errand|hire|employment|paid work|need help|help you|what needs doing)\b/i],
  ["rumour", /\b(rumou?r|gossip|heard|whisper|news|happenings|unusual happened|strange sight|where|missing|vanished|disappeared|last seen|last route|whereabouts|footprints|trail|red thread)\b/i],
  ["faction", /\b(faction|sect|clan|house|alliance|organization|organisation|leader|members|affiliation|rivals)\b/i],
  ["history", /\b(history|historical|past of|origin|founding|ancient|long ago|old story|legend|great conflict|war|battle)\b/i],
  ["personal", /\b(yourself|about you|your past|your family|your childhood|where did you come from|what brought you|personal story|your secret)\b/i],
  ["persuade", /\b(please|persuade|convince|agree|accept my|let me|make an exception|trust me|hear me out|reconsider|give me a chance)\b/i],
  ["insight", /\b(lying|hide|hiding|conceal|read your|expression|afraid|fear|nervous|troubled|holding back|unsaid|not saying|whole truth)\b/i],
  ["intimidate", /\b(threat|intimidat|force|obey|or else|regret|scare|back down|consequences|stand down|test me)\b/i],
];

function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export function getNpcReplySuggestions(
  save: Save,
  npcId: NpcId,
  search = "",
  lastChoiceId?: ConversationChoiceId,
  lastNpcText = "",
): NpcReplySuggestion[] {
  const available = getNpcConversationChoices(save, npcId);
  const suggestions: NpcReplySuggestion[] = [];

  for (const choice of available) {
    const library = REPLY_LIBRARY[choice.id];
    const followUps = choice.id === lastChoiceId ? FOLLOW_UP_LIBRARY[choice.id] ?? [] : [];
    const messages = [...followUps, ...library.messages];
    messages.forEach((message, index) => suggestions.push({
      id: `${choice.id}-${index}-${message}`,
      choiceId: choice.id,
      category: library.category,
      message,
    }));
  }

  if (lastNpcText && lastChoiceId) {
    for (const entry of CONTEXTUAL_FOLLOW_UPS) {
      if (entry.topic !== lastChoiceId || !entry.pattern.test(lastNpcText)) continue;
      entry.messages.forEach((message, index) => suggestions.unshift({
        id: `context-${entry.topic}-${index}-${message}`,
        choiceId: entry.topic,
        category: `Follow up · ${REPLY_LIBRARY[entry.topic].category}`,
        message,
      }));
    }
  }

  const query = normalize(search);
  if (!query) return suggestions;
  return suggestions.filter((suggestion) => {
    const haystack = normalize(`${suggestion.category} ${suggestion.message}`);
    return query.split(" ").every((part) => haystack.includes(part));
  });
}

export function interpretNpcReply(save: Save, npcId: NpcId, rawMessage: string): NpcReplyInterpretation {
  const campaignClueQuestion = String(rawMessage).toLocaleLowerCase().replace(/[’']/g, "'").trim();
  if (
    npcId === "grandmother"
    && /\\blin\\b/.test(campaignClueQuestion)
    && /\\b(where|went|gone|missing|last route|last seen|whereabouts|what happened|disappeared|vanished)\\b/.test(campaignClueQuestion)
  ) {
    return { status: "matched", choiceId: "rumour" };
  }

  const message = rawMessage.trim();
  if (!message) return { status: "invalid", message: "Write a reply before sending it." };
  if (message.length > NPC_REPLY_MAX_LENGTH) {
    return { status: "invalid", message: `Keep the reply to ${NPC_REPLY_MAX_LENGTH} characters or fewer.` };
  }

  const availableChoices = getNpcConversationChoices(save, npcId);
  if (availableChoices.length === 0) {
    return { status: "invalid", message: "This person is not available for conversation here." };
  }

  const normalized = normalize(message);
  const matches = INTENT_PATTERNS
    .filter(([, pattern]) => pattern.test(normalized))
    .map(([choiceId]) => choiceId);
  const uniqueMatches = [...new Set(matches)];

  if (uniqueMatches.length === 0) {
    return {
      status: "unmatched",
      message: "I cannot identify the subject of that reply. Try a clearer phrase or choose a prepared response.",
    };
  }

  if (uniqueMatches.length > 1) {
    return { status: "ambiguous", choiceIds: uniqueMatches };
  }

  const choiceId = uniqueMatches[0];
  if (!availableChoices.some((choice) => choice.id === choiceId)) {
    return {
      status: "locked",
      choiceId,
      message: choiceId === "personal"
        ? "This person has not trusted you enough to discuss their past."
        : "That subject is not available in this conversation yet.",
    };
  }

  return { status: "matched", choiceId };
}
