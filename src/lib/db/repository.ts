import { createHash, randomUUID } from "node:crypto";
import { asc, desc, eq, gt, inArray } from "drizzle-orm";
import { restore, type Save } from "@/jianghu/engine";
import { getLocalDatabase } from "./database";
import { characterSaves, characters, chronicleEntries, worldEventLog } from "./schema";
import type { WorldEvent } from "@/jianghu/world-simulation";

const LOCAL_CHARACTER_ID = "local-player";
const MAX_SAVE_SNAPSHOTS = 20;

function checksum(payload: string): string {
  return createHash("sha256").update(payload).digest("hex");
}

export function loadLocalSaveRecord(): { save: Save; updatedAt: number; recoveredFromBackup: boolean } | null {
  const { orm } = getLocalDatabase();
  const snapshots = orm
    .select()
    .from(characterSaves)
    .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
    .orderBy(desc(characterSaves.createdAt))
    .limit(MAX_SAVE_SNAPSHOTS)
    .all();

  if (snapshots.length === 0) return null;

  for (const [index, snapshot] of snapshots.entries()) {
    if (checksum(snapshot.payload) !== snapshot.checksum) continue;
    const save = restore(snapshot.payload);
    if (!save) continue;
    return {
      save,
      updatedAt: snapshot.createdAt.getTime(),
      recoveredFromBackup: index > 0,
    };
  }

  throw new Error("All local save snapshots failed integrity validation.");
}

export function loadLocalSave(): Save | null {
  return loadLocalSaveRecord()?.save ?? null;
}

export function persistLocalSave(save: Save): void {
  const { orm } = getLocalDatabase();
  const payload = JSON.stringify(save);

  orm.transaction((transaction) => {
    const [latestSnapshot] = transaction
      .select({ createdAt: characterSaves.createdAt })
      .from(characterSaves)
      .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
      .orderBy(desc(characterSaves.createdAt))
      .limit(1)
      .all();
    const latestTimestamp = latestSnapshot?.createdAt.getTime() ?? 0;
    const now = new Date(Math.max(Date.now(), latestTimestamp + 1));

    transaction
      .insert(characters)
      .values({
        id: LOCAL_CHARACTER_ID,
        name: save.name,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: characters.id,
        set: { name: save.name, updatedAt: now },
      })
      .run();

    transaction
      .insert(characterSaves)
      .values({
        id: randomUUID(),
        characterId: LOCAL_CHARACTER_ID,
        version: save.version,
        payload,
        checksum: checksum(payload),
        createdAt: now,
      })
      .run();

    for (const entry of save.journal) {
      transaction
        .insert(chronicleEntries)
        .values({
          id: entry.id,
          characterId: LOCAL_CHARACTER_ID,
          day: entry.day,
          title: entry.title,
          body: entry.text,
          createdAt: now,
        })
        .onConflictDoNothing()
        .run();
    }

    const discoveryEventId = `local-discovery:${save.place}`;
    const [existingDiscovery] = transaction
      .select({ id: worldEventLog.id })
      .from(worldEventLog)
      .where(eq(worldEventLog.id, discoveryEventId))
      .limit(1)
      .all();

    if (!existingDiscovery) {
      const [latestWorldEvent] = transaction
        .select({ sequence: worldEventLog.sequence })
        .from(worldEventLog)
        .orderBy(desc(worldEventLog.sequence))
        .limit(1)
        .all();
      const event: WorldEvent = {
        id: discoveryEventId,
        sequence: (latestWorldEvent?.sequence ?? 0) + 1,
        scope: "personal",
        scopeId: LOCAL_CHARACTER_ID,
        actorId: LOCAL_CHARACTER_ID,
        tick: Math.max(0, (save.day - 1) * 1440 + save.hour * 60 + save.minute),
        type: "location.discovered",
        data: { locationId: save.place },
      };
      transaction.insert(worldEventLog).values({
        id: event.id,
        sequence: event.sequence,
        scope: event.scope,
        scopeId: event.scopeId ?? null,
        actorId: event.actorId,
        eventType: event.type,
        tick: event.tick,
        payload: JSON.stringify(event),
        createdAt: now,
      }).run();
    }

    const snapshots = transaction
      .select({ id: characterSaves.id })
      .from(characterSaves)
      .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
      .orderBy(desc(characterSaves.createdAt))
      .all();

    const obsolete = snapshots.slice(MAX_SAVE_SNAPSHOTS).map((snapshot) => snapshot.id);
    if (obsolete.length > 0) {
      transaction.delete(characterSaves).where(inArray(characterSaves.id, obsolete)).run();
    }
  });
}

export function clearLocalSave(): void {
  const { orm } = getLocalDatabase();
  orm.delete(characters).where(eq(characters.id, LOCAL_CHARACTER_ID)).run();
}


export function appendWorldEvents(events: readonly WorldEvent[]): void {
  if (events.length === 0) return;
  const { orm } = getLocalDatabase();
  const ordered = [...events].sort((a, b) => a.sequence - b.sequence);
  const now = new Date();

  orm.transaction((transaction) => {
    const [latest] = transaction
      .select({ sequence: worldEventLog.sequence })
      .from(worldEventLog)
      .orderBy(desc(worldEventLog.sequence))
      .limit(1)
      .all();
    let lastSequence = latest?.sequence ?? 0;

    for (const event of ordered) {
      if (!event.id.trim() || !event.actorId.trim()) throw new Error("World event ID and actor ID are required.");
      if (!Number.isSafeInteger(event.sequence) || event.sequence < 1) throw new Error("World event sequence must be a positive safe integer.");
      if (!Number.isSafeInteger(event.tick) || event.tick < 0) throw new Error("World event tick must be a non-negative safe integer.");
      const payload = JSON.stringify(event);
      const [existing] = transaction
        .select({ id: worldEventLog.id, payload: worldEventLog.payload })
        .from(worldEventLog)
        .where(eq(worldEventLog.id, event.id))
        .limit(1)
        .all();
      if (existing) {
        if (existing.payload !== payload) throw new Error("World event ID was replayed with a different payload.");
        continue;
      }
      if (event.sequence <= lastSequence) throw new Error("World event sequence must increase beyond the persisted sequence.");
      const [sequenceCollision] = transaction
        .select({ id: worldEventLog.id })
        .from(worldEventLog)
        .where(eq(worldEventLog.sequence, event.sequence))
        .limit(1)
        .all();
      if (sequenceCollision) throw new Error("World event sequence is already occupied by another event.");

      transaction.insert(worldEventLog).values({
        id: event.id,
        sequence: event.sequence,
        scope: event.scope,
        scopeId: event.scopeId ?? null,
        actorId: event.actorId,
        eventType: event.type,
        tick: event.tick,
        payload,
        createdAt: now,
      }).run();
      lastSequence = event.sequence;
    }
  });
}

export function loadWorldEventsAfter(sequence = 0): WorldEvent[] {
  if (!Number.isSafeInteger(sequence) || sequence < 0) throw new Error("World event cursor must be a non-negative safe integer.");
  const { orm } = getLocalDatabase();
  return orm
    .select({ payload: worldEventLog.payload })
    .from(worldEventLog)
    .where(gt(worldEventLog.sequence, sequence))
    .orderBy(asc(worldEventLog.sequence))
    .all()
    .map((row) => JSON.parse(row.payload) as WorldEvent);
}

export function getLastWorldEventSequence(): number {
  const { orm } = getLocalDatabase();
  const [latest] = orm
    .select({ sequence: worldEventLog.sequence })
    .from(worldEventLog)
    .orderBy(desc(worldEventLog.sequence))
    .limit(1)
    .all();
  return latest?.sequence ?? 0;
}
