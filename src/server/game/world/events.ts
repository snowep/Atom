import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { worldEvents, worldMemories, worldNpcs } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

export type WorldEventInput = {
  worldId: string;
  locationId: string | null;
  eventType: string;
  title: string;
  description: string;
  clockHour: number;
  actorNpcIds?: string[];
  now?: Date;
};

/**
 * Suppress repeated local signals while allowing the same condition to be
 * reported again after its quiet period. The event remains in persistent history.
 */
export function recordWorldEventIfAbsentTx(
  tx: GameTransaction,
  input: WorldEventInput,
  quietHours = 6,
): string | null {
  if (!Number.isSafeInteger(quietHours) || quietHours < 1) {
    throw new RangeError("World event quiet period must be a positive integer.");
  }
  if (input.locationId === null) {
    return recordWorldEventTx(tx, input);
  }
  const previous = tx.select().from(worldEvents).where(and(
    eq(worldEvents.worldId, input.worldId),
    eq(worldEvents.locationId, input.locationId),
    eq(worldEvents.eventType, input.eventType),
    eq(worldEvents.title, input.title),
  )).orderBy(desc(worldEvents.clockHour)).limit(1).get();
  if (previous && input.clockHour >= previous.clockHour
    && input.clockHour - previous.clockHour < quietHours) {
    return null;
  }
  return recordWorldEventTx(tx, input);
}

export function recordWorldEventTx(tx: GameTransaction, input: WorldEventInput): string {
  const now = input.now ?? new Date();
  const eventId = randomUUID();
  tx.insert(worldEvents).values({
    id: eventId,
    worldId: input.worldId,
    locationId: input.locationId,
    eventType: input.eventType,
    title: input.title,
    description: input.description,
    clockHour: input.clockHour,
    payload: JSON.stringify({ actorNpcIds: input.actorNpcIds ?? [] }),
    createdAt: now,
  }).run();

  const observers = input.locationId
    ? tx.select().from(worldNpcs).where(and(
      eq(worldNpcs.worldId, input.worldId),
      eq(worldNpcs.locationId, input.locationId),
    )).all()
    : [];
  const observerIds = new Set([
    ...observers.map((npc) => npc.id),
    ...(input.actorNpcIds ?? []),
  ]);
  for (const npcId of observerIds) {
    tx.insert(worldMemories).values({
      id: randomUUID(),
      worldId: input.worldId,
      npcId,
      eventId,
      knowledgeKind: "witnessed",
      sourceNpcId: null,
      clockHour: input.clockHour,
      payload: JSON.stringify({
        summary: input.title + ": " + input.description,
        source: "direct-observation",
        locationId: input.locationId,
      }),
      createdAt: now,
    }).run();
  }
  return eventId;
}
