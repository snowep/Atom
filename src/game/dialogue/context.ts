import type { DialogueContext } from "./types";
import type { IntentMatch } from "./intents";

export type ContextHistoryEntry = {
  intent: string;
  resolvedTopic: string | null;
};

export type ResolvedIntent = {
  match: IntentMatch;
  resolvedTopic: string | null;
  finalScore: number;
};

const STOP_WORDS = new Set(["the", "a", "an", "there", "was", "is", "about", "with", "for", "on", "to", "of", "need", "any", "help", "me", "you"]);

function normalizedWords(value: string): string[] {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/u).filter(Boolean);
}

function aliasMatches(topic: string, aliases: string[]): boolean {
  const normalizedTopic = normalizedWords(topic);
  const topicSet = new Set(normalizedTopic);
  return aliases.some((alias) => {
    const normalizedAlias = alias.toLowerCase().trim();
    if (normalizedAlias.length === 0) return false;
    if (topic.toLowerCase().includes(normalizedAlias)) return true;
    const aliasWords = normalizedWords(normalizedAlias).filter((word) => !STOP_WORDS.has(word));
    return aliasWords.length > 0 && aliasWords.every((word) => topicSet.has(word));
  });
}

function resolveQuestTopic(topic: string, ctx: DialogueContext): string | null {
  const matching = ctx.availableQuests.filter((quest) =>
    aliasMatches(topic, [quest.id.replace(/-/g, " "), quest.title, ...quest.aliases]),
  );
  if (matching.length === 1) return matching[0].id;
  if (matching.length > 1) {
    const unlocked = matching.filter((quest) => quest.status === "available" || quest.status === "active");
    return unlocked.length === 1 ? unlocked[0].id : null;
  }
  return null;
}

/**
 * Context disambiguation is deliberately bounded to facts available to this
 * NPC and this player. It never searches unrelated NPC knowledge or world state.
 */
export function resolveContext(
  match: IntentMatch,
  ctx: DialogueContext,
  conversationHistory: ContextHistoryEntry[],
): ResolvedIntent {
  let resolvedTopic: string | null = null;
  let contextBonus = 0;

  switch (match.intent) {
    case "accept_quest":
    case "decline_quest":
    case "ask_about_quest": {
      if (match.slots.topic) {
        resolvedTopic = resolveQuestTopic(match.slots.topic, ctx);
        if (resolvedTopic) contextBonus = 0.2;
      }

      if (!resolvedTopic && (match.intent === "accept_quest" || match.intent === "decline_quest")) {
        for (let index = conversationHistory.length - 1; index >= 0; index -= 1) {
          const topic = conversationHistory[index].resolvedTopic;
          if (!topic) continue;
          const candidate = ctx.availableQuests.find((quest) => quest.id === topic);
          if (candidate && (candidate.status === "available" || candidate.status === "active" || candidate.status === "locked")) {
            resolvedTopic = topic;
            contextBonus = 0.15;
            break;
          }
        }
      }

      if (!resolvedTopic && match.intent === "ask_about_quest") {
        const candidates = ctx.availableQuests.filter((quest) => quest.status === "available" || quest.status === "active");
        if (candidates.length === 1) {
          resolvedTopic = candidates[0].id;
          contextBonus = 0.1;
        }
      }
      break;
    }
    case "ask_for_directions": {
      const destination = match.slots.destination;
      if (destination) {
        const target = ctx.knownLocations.find((location) =>
          aliasMatches(destination, [location.id.replace(/-/g, " "), location.name, ...location.aliases]),
        );
        if (target) {
          resolvedTopic = target.id;
          contextBonus = 0.2;
        }
      }
      break;
    }
    case "ask_about_faction": {
      if (ctx.factionName && match.slots.topic && match.slots.topic.toLowerCase().includes(ctx.factionName.toLowerCase())) {
        resolvedTopic = ctx.factionName;
        contextBonus = 0.2;
      } else if (ctx.factionName && match.matchedPattern.toLowerCase().includes(ctx.factionName.toLowerCase())) {
        resolvedTopic = ctx.factionName;
        contextBonus = 0.15;
      }
      break;
    }
    default:
      break;
  }

  return { match, resolvedTopic, finalScore: Math.min(1, match.score + contextBonus) };
}
