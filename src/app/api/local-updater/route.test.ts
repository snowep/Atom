import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { POST } from "./route";

test("local updater rejects a foreign Origin header", async () => {
  const request = new NextRequest("http://localhost:3000/api/local-updater", {
    method: "POST",
    headers: { origin: "https://attacker.example", "content-type": "application/json" },
    body: JSON.stringify({ action: "check" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});

test("local updater rejects non-loopback requests", async () => {
  const request = new NextRequest("https://game.example/api/local-updater", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "check" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});

test("local updater rejects POST requests without an Origin header", async () => {
  const request = new NextRequest("http://localhost:3000/api/local-updater", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "check" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});
