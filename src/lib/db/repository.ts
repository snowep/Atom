import { createHash, randomUUID } from "node:crypto";
import { desc, eq, inArray } from "drizzle-orm";
import { restore, type Save } from "@/jianghu/engine";
import { getLocalDatabase } from "./database";
import { characterSaves, characters, chronicleEntries } from "./schema";

const LOCAL_CHARACTER_ID = "local-player";
const MAX_SAVE_SNAPSHOTS = 20;

function checksum(payload: string): string {
  return createHash("sha256").update(payload).digest("hex");
}

export function loadLocalSaveRecord(): { save: Save; updatedAt: number } | null {
  const { orm } = getLocalDatabase();
  const [snapshot] = orm
    .select()
    .from(characterSaves)
    .where(eq(characterSaves.characterId, LOCAL_CHARACTER_ID))
    .orderBy(desc(characterSaves.createdAt))
    .limit(1)
    .all();

  if (!snapshot) return null;
  if (checksum(snapshot.payload) !== snapshot.checksum) {
    throw new Error("Local save checksum validation failed.");
  }

  const save = restore(snapshot.payload);
  if (!save) throw new Error("Local save payload is invalid or unsupported.");
  return { save, updatedAt: snapshot.createdAt.getTime() };
}

export function loadLocalSave(): Save | null {
  return loadLocalSaveRecord()?.save ?? null;
}

export function persistLocalSave(save: Save): void {
  const { orm } = getLocalDatabase();
  const now = new Date();
  const payload = JSON.stringify(save);

  orm.transaction((transaction) => {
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
