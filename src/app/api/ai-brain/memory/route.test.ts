import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { GET, POST } from "./route";

test("local NPC memory preserves exact conversation text and makes retry writes idempotent", async () => {
  const marker = "local-memory-regression-" + randomUUID();
  const sourceEventId = "conversation-" + randomUUID();
  const playerMessage = 'Please remember the phrase "red lantern at dusk": ' + marker;
  const npcReply = 'I heard you say "red lantern at dusk."\nI will keep it in mind.';
  const payload = {
    npcId: "herbalist",
    sourceEventId,
    playerMessage,
    npcReply,
    place: "village",
    day: 1,
    trustDelta: 0,
    affinityDelta: 0,
  };
  const request = () => new Request("http://localhost:3000/api/ai-brain/memory", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  const first = await POST(request());
  assert.equal(first.status, 200);
  assert.equal((await first.json()).sourceEventId, sourceEventId);

  const retry = await POST(request());
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).sourceEventId, sourceEventId);

  const conflicting = await POST(new Request("http://localhost:3000/api/ai-brain/memory", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ ...payload, playerMessage: "A different message with the same event key." }),
  }));
  assert.equal(conflicting.status, 409);

  const recalled = await GET(new Request("http://localhost:3000/api/ai-brain/memory?npcId=herbalist"));
  assert.equal(recalled.status, 200);
  const memory = await recalled.json();
  const matching = memory.conversations.filter((event: { sourceEventId: string }) => event.sourceEventId === sourceEventId);
  assert.equal(matching.length, 1);
  assert.equal(matching[0].playerText, playerMessage);
  assert.equal(matching[0].npcText, npcReply);
  assert.ok(memory.witnessedEvents.some((event: { summary: string }) => event.summary.includes(marker)));
});

test("NPC memory rejects non-loopback reads and writes", async () => {
  const body = JSON.stringify({ npcId: "herbalist", playerMessage: "hello", npcReply: "hello", place: "village", day: 1, trustDelta: 0, affinityDelta: 0 });
  const post = await POST(new Request("https://game.example/api/ai-brain/memory", { method: "POST", headers: { "content-type": "application/json" }, body }));
  const get = await GET(new Request("https://game.example/api/ai-brain/memory?npcId=herbalist"));
  assert.equal(post.status, 403);
  assert.equal(get.status, 403);
});

test("NPC memory rejects foreign origins on loopback requests", async () => {
  const response = await POST(new Request("http://localhost:3000/api/ai-brain/memory", {
    method: "POST",
    headers: { origin: "https://attacker.example", "content-type": "application/json" },
    body: "{}",
  }));
  assert.equal(response.status, 403);
});
