import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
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
      knowledgeKind: (input.actorNpcIds ?? []).includes(npcId) ? "witnessed" : "witnessed",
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
