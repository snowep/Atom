import { randomUUID } from "node:crypto";
import { asc, desc, eq, gt, inArray, like, or } from "drizzle-orm";
import { places, restore, type Save } from "@/jianghu/engine";
import { getLocalDatabase } from "./database";
import { checksumSerialized } from "@/lib/checksum";
import { invalidateWorldStateCache } from "./world-state-cache";
import { characterSaves, characters, chronicleEntries, npcMemoryEvents, worldEventLog } from "./schema";
import type { WorldEvent } from "@/jianghu/world-simulation";

const LOCAL_CHARACTER_ID = "local-player";
const MAX_SAVE_SNAPSHOTS = 20;

function sameWorldEventIdentity(existingPayload: string, candidate: WorldEvent): boolean {
  let existing: WorldEvent;
  try {
    existing = JSON.parse(existingPayload) as WorldEvent;
  } catch {
    return false;
  }
  return existing.id === candidate.id
    && existing.scope === candidate.scope
    && existing.scopeId === candidate.scopeId
    && existing.actorId === candidate.actorId
    && (candidate.type === "location.discovered" || existing.tick === candidate.tick)
    && existing.type === candidate.type
    && JSON.stringify(existing.data) === JSON.stringify(candidate.data);
}

export type SaveSnapshotRejectionReason = "checksum-mismatch" | "invalid-payload" | "unsupported-version";

export type SaveSnapshotDiagnostic = {
  id: string;
  version: number;
  createdAt: number;
  reason: SaveSnapshotRejectionReason;
  payload: string;
  checksum: string;
};

export type LocalSaveRecoveryDetails = {
  status: "clean" | "recovered";
  restoredSnapshotId: string;
  skippedSnapshots: Array<Pick<SaveSnapshotDiagnostic, "id" | "version" | "createdAt" | "reason">>;
};

export class LocalSaveConflictError extends Error {
  constructor(
    readonly expectedUpdatedAt: number,
    readonly actualUpdatedAt: number,
  ) {
    super("The save changed in another tab. Reload the latest save before continuing.");
    this.name = "LocalSaveConflictError";
  }
}

export class LocalSaveRecoveryError extends Error {
  readonly rawSnapshots: SaveSnapshotDiagnostic[];

  constructor(rawSnapshots: SaveSnapshotDiagnostic[]) {
    super("Every retained local save snapshot is corrupt or uses an unsupported version.");
    this.name = "LocalSaveRecoveryError";
    this.rawSnapshots = rawSnapshots;
  }
}

function inspectSnapshot(snapshot: typeof characterSaves.$inferSelect): { save: Save } | { reason: SaveSnapshotRejectionReason } {
  if (checksumSerialized(snapshot.payload) !== snapshot.checksum) return { reason: "checksum-mismatch" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(snapshot.payload);
  } catch {
    return { reason: "invalid-payload" };
  }

  if (!parsed || typeof parsed !== "object" || !("version" in parsed)
    || !Number.isInteger(parsed.version) || typeof parsed.version !== "number"
    || parsed.version < 1 || parsed.version > 19) {
    return { reason: "unsupported-version" };
  }
  if (snapshot.version !== parsed.version) return { reason: "invalid-payload" };

  const save = restore(snapshot.payload);
  return save ? { save } : { reason: "invalid-payload" };
}

export function loadLocalSaveRecord(): {
  save: Save;
  updatedAt: number;
  recoveredFromBackup: boolean;
  recovery: LocalSaveRecoveryDetails;
} | null {
  const { orm } = getLocalDatabase();
  const snapshots = orm
    .select()
    .from(characterSaves)
    .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
    .orderBy(desc(characterSaves.createdAt), desc(characterSaves.id))
    .all();

  if (snapshots.length === 0) return null;

  const skippedSnapshots: LocalSaveRecoveryDetails["skippedSnapshots"] = [];
  const rawRejectedSnapshots: SaveSnapshotDiagnostic[] = [];

  for (const snapshot of snapshots) {
    const inspected = inspectSnapshot(snapshot);
    if ("reason" in inspected) {
      const diagnostic: SaveSnapshotDiagnostic = {
        id: snapshot.id,
        version: snapshot.version,
        createdAt: snapshot.createdAt.getTime(),
        reason: inspected.reason,
        payload: snapshot.payload,
        checksum: snapshot.checksum,
      };
      skippedSnapshots.push({
        id: diagnostic.id,
        version: diagnostic.version,
        createdAt: diagnostic.createdAt,
        reason: diagnostic.reason,
      });
      rawRejectedSnapshots.push(diagnostic);
      continue;
    }

    return {
      save: inspected.save,
      updatedAt: snapshot.createdAt.getTime(),
      recoveredFromBackup: skippedSnapshots.length > 0,
      recovery: {
        status: skippedSnapshots.length > 0 ? "recovered" : "clean",
        restoredSnapshotId: snapshot.id,
        skippedSnapshots,
      },
    };
  }

  throw new LocalSaveRecoveryError(rawRejectedSnapshots);
}

export function loadLocalSave(): Save | null {
  return loadLocalSaveRecord()?.save ?? null;
}

export function persistLocalSave(save: Save, expectedUpdatedAt?: number): number {
  const { orm } = getLocalDatabase();
  const payload = JSON.stringify(save);

  const updatedAt = orm.transaction((transaction) => {
    const previousSnapshots = transaction
      .select()
      .from(characterSaves)
      .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
      .orderBy(desc(characterSaves.createdAt), desc(characterSaves.id))
      .all();
    const latestTimestamp = previousSnapshots[0]?.createdAt.getTime() ?? 0;
    let previousSave: Save | null = null;
    let actualUpdatedAt = 0;
    for (const snapshot of previousSnapshots) {
      const inspected = inspectSnapshot(snapshot);
      if ("reason" in inspected) continue;
      previousSave = inspected.save;
      actualUpdatedAt = snapshot.createdAt.getTime();
      break;
    }
    if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== actualUpdatedAt) {
      throw new LocalSaveConflictError(expectedUpdatedAt, actualUpdatedAt);
    }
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
        checksum: checksumSerialized(payload),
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

    const pendingEvents: WorldEvent[] = [{
      id: `local-discovery:${save.place}`,
      sequence: 0,
      scope: "personal",
      scopeId: LOCAL_CHARACTER_ID,
      actorId: LOCAL_CHARACTER_ID,
      tick: Math.max(0, (save.day - 1) * 1440 + save.hour * 60 + save.minute),
      type: "location.discovered",
      data: { locationId: save.place },
    }];

    if (previousSave) {
      const previousJournalIds = new Set(previousSave.journal.map((entry) => entry.id));
      const newJournalEntries = save.journal.filter((entry) => !previousJournalIds.has(entry.id));
      for (const entry of newJournalEntries) {
        const normalizedTitle = entry.title.trim().toLowerCase();
        const actionType = normalizedTitle === "journey continued"
          ? "travel"
          : normalizedTitle === "foraging"
            ? "gather"
            : normalizedTitle.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gameplay";
        const actionPlace = entry.place && places[entry.place] ? entry.place : save.place;
        const eventTick = Math.max(0,
          (entry.day - 1) * 1440 + (entry.hour ?? 0) * 60 + (entry.minute ?? 0),
        );
        pendingEvents.push({
          id: `local-player-action:${entry.id}`,
          sequence: 0,
          scope: "personal",
          scopeId: LOCAL_CHARACTER_ID,
          actorId: LOCAL_CHARACTER_ID,
          tick: eventTick,
          type: "player.action",
          data: { journalEntryId: entry.id, actionType, title: entry.title, summary: entry.text, placeId: actionPlace },
        });

        if (entry.title === "Foraging") {
          const item = places[actionPlace].resources.find((resource) =>
            entry.text.startsWith(`Gathered 1 ${resource}.`),
          );
          if (item) {
            pendingEvents.push({
              id: `local-resource-harvest:${entry.id}`,
              sequence: 0,
              scope: "regional",
              scopeId: places[actionPlace].region,
              actorId: LOCAL_CHARACTER_ID,
              tick: eventTick,
              type: "resource.harvested",
              data: { nodeId: `${actionPlace}:${item}`, quantity: 1 },
            });
          }
        }
      }

      const previousRecordIds = new Set(previousSave.worldEvents.map((event) => event.id));
      const newRecords = save.worldEvents.filter((event) => !previousRecordIds.has(event.id));

      for (const record of newRecords) {
        const place = places[record.place];
        if (!place) throw new Error(`World event ${record.id} references an unknown place: ${record.place}.`);
        if (record.title === "Foraging") {
          const item = place.resources.find((resource) =>
            record.text.startsWith(`Gathered 1 ${resource}.`),
          );
          if (item) {
            pendingEvents.push({
              id: `local-resource-harvest:${record.id}`,
              sequence: 0,
              scope: "regional",
              scopeId: place.region,
              actorId: LOCAL_CHARACTER_ID,
              tick: Math.max(0, (record.day - 1) * 1440 + record.hour * 60 + record.minute),
              type: "resource.harvested",
              data: { nodeId: `${record.place}:${item}`, quantity: 1 },
            });
          }
        }

        if (record.title === "Territory changed hands") {
          const factionId = save.territories[record.place]?.controller;
          if (factionId) {
            pendingEvents.push({
              id: `local-territory-capture:${record.id}`,
              sequence: 0,
              scope: "regional",
              scopeId: place.region,
              actorId: "world-simulation",
              tick: Math.max(0, (record.day - 1) * 1440 + record.hour * 60 + record.minute),
              type: "territory.captured",
              data: { regionId: record.place, factionId },
            });
          }
        }
      }
    }

    const [latestWorldEvent] = transaction
      .select({ sequence: worldEventLog.sequence })
      .from(worldEventLog)
      .orderBy(desc(worldEventLog.sequence))
      .limit(1)
      .all();
    let lastWorldSequence = latestWorldEvent?.sequence ?? 0;

    for (const pendingEvent of pendingEvents) {
      const [existing] = transaction
        .select({ id: worldEventLog.id, payload: worldEventLog.payload })
        .from(worldEventLog)
        .where(eq(worldEventLog.id, pendingEvent.id))
        .limit(1)
        .all();
      if (existing) {
        if (!sameWorldEventIdentity(existing.payload, pendingEvent)) {
          throw new Error(`World event ID ${pendingEvent.id} was replayed with different event data.`);
        }
        continue;
      }

      const event: WorldEvent = { ...pendingEvent, sequence: ++lastWorldSequence };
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
      .select({ id: characterSaves.id, createdAt: characterSaves.createdAt })
      .from(characterSaves)
      .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
      .orderBy(desc(characterSaves.createdAt), desc(characterSaves.id))
      .all();

    const keep = new Set(snapshots.slice(0, MAX_SAVE_SNAPSHOTS).map((snapshot) => snapshot.id));
    const days = new Set<string>();
    for (const snapshot of snapshots) {
      const day = snapshot.createdAt.toISOString().slice(0, 10);
      if (days.size < 7 && !days.has(day)) {
        days.add(day);
        keep.add(snapshot.id);
      }
    }
    const obsolete = snapshots.filter((snapshot) => !keep.has(snapshot.id)).map((snapshot) => snapshot.id);
    if (obsolete.length > 0) {
      transaction.delete(characterSaves).where(inArray(characterSaves.id, obsolete)).run();
    }
    return now.getTime();
  });
  return updatedAt;
}

export function clearLocalSave(expectedUpdatedAt?: number): void {
  const { orm } = getLocalDatabase();
  orm.transaction((transaction) => {
    if (expectedUpdatedAt !== undefined) {
      const snapshots = transaction
        .select()
        .from(characterSaves)
        .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
        .orderBy(desc(characterSaves.createdAt), desc(characterSaves.id))
        .all();
      let actualUpdatedAt = 0;
      for (const snapshot of snapshots) {
        const inspected = inspectSnapshot(snapshot);
        if ("reason" in inspected) continue;
        actualUpdatedAt = snapshot.createdAt.getTime();
        break;
      }
      if (expectedUpdatedAt !== actualUpdatedAt) {
        throw new LocalSaveConflictError(expectedUpdatedAt, actualUpdatedAt);
      }
    }
    // NPC conversation and witnessed-memory rows are journey history too.
    // Clear them atomically so a new local character cannot recall the prior journey.
    transaction.delete(npcMemoryEvents).run();

    // Local territory-capture events use the simulation actor, but retain
    // the local-* event ID namespace so a new journey cannot replay them.
    transaction
      .delete(worldEventLog)
      .where(or(
        eq(worldEventLog.actorId, LOCAL_CHARACTER_ID),
        eq(worldEventLog.scopeId, LOCAL_CHARACTER_ID),
        like(worldEventLog.id, "local-%"),
      ))
      .run();
    transaction.delete(characters).where(eq(characters.id, LOCAL_CHARACTER_ID)).run();
  });
  invalidateWorldStateCache();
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
