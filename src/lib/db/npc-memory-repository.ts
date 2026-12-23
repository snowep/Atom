import { randomUUID } from "node:crypto";
import { getLocalDatabase } from "./database";
import type { NpcMemoryEvent } from "@/jianghu/npc-memory";

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS npc_memory_events (
  id TEXT PRIMARY KEY NOT NULL,
  npc_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  scope TEXT NOT NULL,
  day INTEGER NOT NULL,
  place TEXT NOT NULL,
  summary TEXT NOT NULL,
  player_text TEXT,
  npc_text TEXT,
  trust_delta INTEGER NOT NULL DEFAULT 0,
  affinity_delta INTEGER NOT NULL DEFAULT 0,
  promise_status TEXT,
  source_event_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(npc_id, source_event_id, kind)
);
CREATE INDEX IF NOT EXISTS npc_memory_events_npc_day_idx
  ON npc_memory_events(npc_id, day, created_at);
`;

type StoredRow = {
  id: string; npc_id: string; kind: NpcMemoryEvent["kind"]; scope: NpcMemoryEvent["scope"];
  day: number; place: string; summary: string; player_text: string | null; npc_text: string | null;
  trust_delta: number; affinity_delta: number; promise_status: NpcMemoryEvent["promiseStatus"] | null;
  source_event_id: string; created_at: number;
};

function ensureTable() {
  getLocalDatabase().sqlite.exec(CREATE_TABLE);
}

function mapStoredRow(row: StoredRow): NpcMemoryEvent {
  return {
    id: row.id,
    npcId: row.npc_id,
    kind: row.kind,
    scope: row.scope,
    day: row.day,
    place: row.place,
    summary: row.summary,
    playerText: row.player_text ?? undefined,
    npcText: row.npc_text ?? undefined,
    trustDelta: row.trust_delta,
    affinityDelta: row.affinity_delta,
    promiseStatus: row.promise_status ?? undefined,
    sourceEventId: row.source_event_id,
    createdAt: row.created_at,
  };
}

export function appendNpcMemoryEvent(input: Omit<NpcMemoryEvent, "id" | "createdAt">): NpcMemoryEvent {
  ensureTable();
  const { sqlite } = getLocalDatabase();
  const event: NpcMemoryEvent = { ...input, id: randomUUID(), createdAt: Date.now() };
  const result = sqlite.prepare(`
    INSERT OR IGNORE INTO npc_memory_events
    (id, npc_id, kind, scope, day, place, summary, player_text, npc_text, trust_delta, affinity_delta, promise_status, source_event_id, created_at)
    VALUES (@id, @npc_id, @kind, @scope, @day, @place, @summary, @player_text, @npc_text, @trust_delta, @affinity_delta, @promise_status, @source_event_id, @created_at)
  `).run({
    id: event.id, npc_id: event.npcId, kind: event.kind, scope: event.scope, day: event.day,
    place: event.place, summary: event.summary, player_text: event.playerText ?? null,
    npc_text: event.npcText ?? null, trust_delta: event.trustDelta ?? 0,
    affinity_delta: event.affinityDelta ?? 0, promise_status: event.promiseStatus ?? null,
    source_event_id: event.sourceEventId, created_at: event.createdAt,
  });

  if (result.changes === 0) {
    const existing = sqlite.prepare(`
      SELECT * FROM npc_memory_events
      WHERE npc_id = ? AND source_event_id = ? AND kind = ?
      LIMIT 1
    `).get(input.npcId, input.sourceEventId, input.kind) as StoredRow | undefined;
    if (!existing) throw new Error("NPC memory insert was ignored but the existing event could not be found.");
    return mapStoredRow(existing);
  }

  return event;
}

export function loadNpcMemoryEvents(npcId: string, limit = 100): NpcMemoryEvent[] {
  ensureTable();
  const rows = getLocalDatabase().sqlite.prepare(`
    SELECT * FROM npc_memory_events WHERE npc_id = ? ORDER BY day DESC, created_at DESC LIMIT ?
  `).all(npcId, Math.max(1, Math.min(500, Math.floor(limit)))) as StoredRow[];
  return rows.reverse().map(mapStoredRow);
}
