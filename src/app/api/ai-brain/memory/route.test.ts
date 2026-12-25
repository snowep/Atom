import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { GET, POST } from "./route";

test("local NPC memory stores and recalls conversations without authentication", async () => {
  const marker = "local-memory-regression-" + randomUUID();
  const response = await POST(new Request("http://localhost:3000/api/ai-brain/memory", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({
      npcId: "herbalist",
      playerMessage: marker,
      npcReply: "I will remember this conversation.",
      place: "village",
      day: 1,
      trustDelta: 0,
      affinityDelta: 0,
    }),
  }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).stored, true);
  const recalled = await GET(new Request("http://localhost:3000/api/ai-brain/memory?npcId=herbalist"));
  assert.equal(recalled.status, 200);
  const memory = await recalled.json();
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
