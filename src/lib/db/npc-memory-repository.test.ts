import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { appendNpcMemoryEvent, loadNpcMemoryEvents } from "./npc-memory-repository";
import { getLocalDatabase } from "./database";

test("duplicate NPC memory writes return the existing persisted event", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-npc-memory-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const input = {
      npcId: "herbalist",
      kind: "conversation" as const,
      scope: "personally-witnessed" as const,
      day: 2,
      place: "village",
      summary: "The player asked about herbs.",
      playerText: "Can you help me?",
      npcText: "I can explain the basics.",
      trustDelta: 2,
      affinityDelta: 1,
      sourceEventId: "stable-source-event",
    };

    const inserted = appendNpcMemoryEvent(input);
    const duplicate = appendNpcMemoryEvent({
      ...input,
      summary: "A conflicting duplicate must not replace the stored row.",
    });

    assert.equal(duplicate.id, inserted.id);
    assert.equal(duplicate.createdAt, inserted.createdAt);
    assert.equal(duplicate.summary, inserted.summary);
    assert.equal(loadNpcMemoryEvents(input.npcId).length, 1);
  } finally {
    sqlite?.close();
    Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});


test("NPC conversation memory survives closing and reopening the local SQLite database", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-npc-memory-restart-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const input = {
      npcId: "herbalist",
      kind: "conversation" as const,
      scope: "personally-witnessed" as const,
      day: 4,
      place: "village",
      summary: "A quote-sensitive conversation.",
      playerText: 'I said, "red lantern at dusk".',
      npcText: 'I will remember "red lantern at dusk".',
      trustDelta: 0,
      affinityDelta: 0,
      sourceEventId: "restart-persistent-conversation",
    };
    const stored = appendNpcMemoryEvent(input);
    sqlite.close();
    Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");
    sqlite = getLocalDatabase().sqlite;

    const reloaded = loadNpcMemoryEvents("herbalist").find((event) => event.sourceEventId === input.sourceEventId);
    assert.equal(reloaded?.id, stored.id);
    assert.equal(reloaded?.playerText, input.playerText);
    assert.equal(reloaded?.npcText, input.npcText);
  } finally {
    sqlite?.close();
    Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
