export type NpcMemoryEventKind = "conversation" | "promise-made" | "promise-kept" | "promise-broken" | "relationship-change" | "witnessed-event" | "disclosed-fact";
export type NpcKnowledgeScope = "personally-witnessed" | "directly-disclosed" | "public-rumour" | "faction-knowledge";

export type NpcMemoryEvent = {
  id: string;
  npcId: string;
  kind: NpcMemoryEventKind;
  scope: NpcKnowledgeScope;
  day: number;
  place: string;
  summary: string;
  playerText?: string;
  npcText?: string;
  trustDelta?: number;
  affinityDelta?: number;
  promiseStatus?: "open" | "kept" | "broken";
  sourceEventId: string;
  createdAt: number;
};

export type NpcMemoryContext = {
  witnessedEvents: Array<{ day: number; place: string; summary: string }>;
  conversations: Array<{
    id: string;
    sourceEventId: string;
    day: number;
    place: string;
    playerText: string;
    npcText: string;
    createdAt: number;
  }>;
  promises: Array<{ day: number; statement: string; status: "open" | "kept" | "broken" }>;
  relationship: { trustDelta: number; affinityDelta: number; interactionCount: number };
  knowledgeBoundaries: string[];
};

export function detectPlayerPromise(text: string): string | null {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (!normalized || normalized.length > 240) return null;
  const promisePattern = /\b(?:i promise|i swear|i give you my word|i(?:'|’)ll|i will|we will|we(?:'|’)ll)\b/i;
  if (!promisePattern.test(normalized)) return null;
  return normalized.slice(0, 240);
}

export function buildNpcMemoryContext(events: NpcMemoryEvent[], maxEvents = 12): NpcMemoryContext {
  const ordered = [...events].sort((a, b) => a.day - b.day || a.createdAt - b.createdAt);
  const witnessed = ordered.filter((event) =>
    event.scope === "personally-witnessed" || event.scope === "directly-disclosed",
  );
  const promises = witnessed.filter((event) =>
    event.kind === "promise-made" && typeof event.playerText === "string",
  ).map((event) => ({
    day: event.day,
    statement: event.playerText!,
    status: event.promiseStatus ?? "open",
  }));
  return {
    witnessedEvents: witnessed.slice(-maxEvents).map((event) => ({
      day: event.day, place: event.place, summary: event.summary,
    })),
    // Keep transcripts structured: parsing display summaries breaks when either
    // speaker uses quotes, punctuation, or multiple lines.
    conversations: witnessed.filter((event) =>
      event.kind === "conversation"
      && typeof event.playerText === "string"
      && typeof event.npcText === "string",
    ).slice(-4).map((event) => ({
      id: event.id,
      sourceEventId: event.sourceEventId,
      day: event.day,
      place: event.place,
      playerText: event.playerText!,
      npcText: event.npcText!,
      createdAt: event.createdAt,
    })),
    promises: promises.slice(-20),
    relationship: {
      trustDelta: ordered.reduce((sum, event) => sum + (event.trustDelta ?? 0), 0),
      affinityDelta: ordered.reduce((sum, event) => sum + (event.affinityDelta ?? 0), 0),
      interactionCount: ordered.filter((event) => event.kind === "conversation").length,
    },
    knowledgeBoundaries: [
      "You may rely only on events in witnessedEvents and facts directly disclosed to you.",
      "You do not know events that occurred outside your presence unless a memory explicitly records disclosure.",
      "Rumours are not confirmed facts. No rumour source is currently supplied, so do not invent rumours.",
      "Promises are commitments, not proof that the promised action was completed.",
      "Do not reveal secrets or knowledge not present in this NPC-scoped memory.",
    ],
  };
}
