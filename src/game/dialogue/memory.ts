export type NpcMemoryKind = "witnessed" | "rumor";

export type NpcMemoryCandidate = {
  summary: string;
  eventType: string;
  knowledgeKind: NpcMemoryKind;
  clockHour: number;
};

export type RankedNpcMemory = NpcMemoryCandidate & {
  relevanceScore: number;
};

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "at", "be", "been", "but", "by", "did", "do", "for",
  "from", "had", "has", "have", "he", "her", "here", "him", "his", "how", "i",
  "in", "is", "it", "me", "my", "of", "on", "or", "our", "she", "that", "the",
  "their", "them", "there", "they", "this", "to", "us", "was", "we", "were",
  "what", "when", "where", "who", "why", "with", "you", "your",
]);

const MAX_MEMORY_RESULTS = 8;

function tokenize(value: string): Set<string> {
  const tokens = value.toLocaleLowerCase().match(
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[\p{L}\p{N}]{2,}/gu,
  ) ?? [];
  return new Set(tokens.filter((token) => !STOP_WORDS.has(token)));
}

/**
 * Retrieves only memories already known to this NPC. Relevance comes from
 * lexical overlap; direct observations receive a small tie-break advantage
 * over rumors, and recent memories rank above older memories at equal overlap.
 * Future-clock memories and malformed/empty summaries are ignored.
 */
export function retrieveRelevantNpcMemories(
  memories: readonly NpcMemoryCandidate[],
  query: string,
  currentClockHour: number,
  limit = 3,
): RankedNpcMemory[] {
  if (!Number.isSafeInteger(currentClockHour) || currentClockHour < 0) {
    throw new RangeError("The memory retrieval clock must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError("The memory retrieval limit must be a positive integer.");
  }

  const queryTokens = tokenize(query);
  if (queryTokens.size === 0) return [];

  const ranked: RankedNpcMemory[] = [];
  for (const memory of memories) {
    const summary = memory.summary.trim().slice(0, 240);
    if (!summary || !Number.isSafeInteger(memory.clockHour) || memory.clockHour < 0) continue;
    if (memory.clockHour > currentClockHour) continue;

    const memoryTokens = tokenize(summary + " " + memory.eventType);
    let overlap = 0;
    for (const token of queryTokens) {
      if (memoryTokens.has(token)) overlap += 1;
    }
    if (overlap === 0) continue;

    const ageHours = currentClockHour - memory.clockHour;
    const recencyBonus = Math.max(0, 1.5 - ageHours / 48);
    const sourceBonus = memory.knowledgeKind === "witnessed" ? 1 : 0;
    ranked.push({
      ...memory,
      summary,
      relevanceScore: overlap * 10 + recencyBonus + sourceBonus,
    });
  }

  return ranked
    .sort((left, right) => {
      const sourceDifference = Number(right.knowledgeKind === "witnessed")
        - Number(left.knowledgeKind === "witnessed");
      return right.relevanceScore - left.relevanceScore
        || right.clockHour - left.clockHour
        || sourceDifference
        || left.eventType.localeCompare(right.eventType)
        || left.summary.localeCompare(right.summary);
    })
    .slice(0, Math.min(limit, MAX_MEMORY_RESULTS));
}
