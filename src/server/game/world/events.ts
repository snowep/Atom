import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, lt } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { worldEvents, worldEventsArchive, worldMemories, worldNpcs } from "@/server/db/schema";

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

export const WORLD_EVENT_RETENTION_HOURS = 24 * 30;
export const MAX_WORLD_EVENTS_ARCHIVED_PER_TICK = 250;

export type WorldEventArchiveResult = {
  archived: number;
  cutoffClockHour: number;
};

/**
 * Move old event history and its NPC knowledge into the archive table.
 * NPC memories are serialized before their active rows are deleted, so the
 * foreign-key relationship does not keep the hot event and memory tables
 * growing indefinitely.
 */
export function archiveOldWorldEventsTx(
  tx: GameTransaction,
  worldId: string,
  currentClockHour: number,
  now: Date,
  retentionHours = WORLD_EVENT_RETENTION_HOURS,
  batchLimit = MAX_WORLD_EVENTS_ARCHIVED_PER_TICK,
): WorldEventArchiveResult {
  if (!Number.isSafeInteger(currentClockHour) || currentClockHour < 0) {
    throw new RangeError("The world archive clock must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(retentionHours) || retentionHours < 24 || retentionHours > 24 * 3650) {
    throw new RangeError("World event retention must be between 24 hours and 10 years.");
  }
  if (!Number.isSafeInteger(batchLimit) || batchLimit < 1 || batchLimit > 1000) {
    throw new RangeError("World event archive batch size must be between 1 and 1000.");
  }

  const cutoffClockHour = Math.max(0, currentClockHour - retentionHours);
  if (cutoffClockHour === 0) return { archived: 0, cutoffClockHour };

  const oldEvents = tx.select().from(worldEvents).where(and(
    eq(worldEvents.worldId, worldId),
    lt(worldEvents.clockHour, cutoffClockHour),
  )).orderBy(asc(worldEvents.clockHour), asc(worldEvents.id)).limit(batchLimit).all();

  for (const event of oldEvents) {
    const memories = tx.select().from(worldMemories).where(eq(worldMemories.eventId, event.id))
      .orderBy(asc(worldMemories.clockHour), asc(worldMemories.createdAt), asc(worldMemories.id))
      .all();
    const payload = JSON.stringify({
      schemaVersion: 1,
      eventPayload: event.payload,
      npcMemories: memories,
    });

    tx.insert(worldEventsArchive).values({
      id: event.id,
      worldId: event.worldId,
      locationId: event.locationId,
      eventType: event.eventType,
      title: event.title,
      description: event.description,
      clockHour: event.clockHour,
      payload,
      createdAt: event.createdAt,
      archivedAt: now,
    }).onConflictDoNothing().run();

    if (memories.length > 0) {
      tx.delete(worldMemories).where(eq(worldMemories.eventId, event.id)).run();
    }
    tx.delete(worldEvents).where(eq(worldEvents.id, event.id)).run();
  }

  return { archived: oldEvents.length, cutoffClockHour };
}

