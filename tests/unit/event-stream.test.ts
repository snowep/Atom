import { describe, expect, it } from "vitest";
import {
  createJsonEventStream,
  MAX_ACTIVE_JSON_EVENT_STREAMS,
} from "@/server/http/event-stream";

async function readUntil(reader: ReadableStreamDefaultReader<Uint8Array>, marker: string): Promise<string> {
  const decoder = new TextDecoder();
  let output = "";
  while (!output.includes(marker)) {
    const result = await reader.read();
    if (result.done) throw new Error("Event stream closed before " + marker + ".");
    output += decoder.decode(result.value);
  }
  return output;
}

describe("JSON server-sent event stream", () => {
  it("publishes the initial snapshot and skips unchanged snapshots", async () => {
    const response = createJsonEventStream(new Request("http://localhost/api/world/stream"), {
      eventName: "world-update", getSnapshot: () => ({ clockHour: 12 }),
      errorMessage: "Updates unavailable.", intervalMs: 250, heartbeatMs: 1_000,
    });
    const reader = response.body?.getReader();
    if (!reader) throw new Error("Expected a readable event stream.");
    try {
      const initial = await readUntil(reader, "event: world-update");
      expect(initial).toContain('"clockHour":12');
      const heartbeat = await readUntil(reader, ": heartbeat");
      expect(heartbeat).not.toContain("event: world-update");
    } finally {
      await reader.cancel();
    }
  });

  it("reports a temporary read failure and publishes again after recovery", async () => {
    let attempts = 0;
    const response = createJsonEventStream(new Request("http://localhost/api/world/stream"), {
      eventName: "world-update",
      getSnapshot: () => {
        attempts += 1;
        if (attempts === 1) throw new Error("database unavailable");
        return { clockHour: 13 };
      },
      errorMessage: "Updates unavailable.", intervalMs: 250, heartbeatMs: 1_000,
    });
    const reader = response.body?.getReader();
    if (!reader) throw new Error("Expected a readable event stream.");
    try {
      const failure = await readUntil(reader, "event: stream-error");
      expect(failure).toContain("Updates unavailable.");
      const recovered = await readUntil(reader, "event: world-update");
      expect(recovered).toContain('"clockHour":13');
    } finally {
      await reader.cancel();
    }
  });

  it("caps concurrent streams and releases capacity when clients disconnect", async () => {
    const readers: ReadableStreamDefaultReader<Uint8Array>[] = [];
    try {
      for (let index = 0; index < MAX_ACTIVE_JSON_EVENT_STREAMS; index += 1) {
        const response = createJsonEventStream(new Request("http://localhost/api/world/stream"), {
          eventName: "world-update", getSnapshot: () => ({ index }),
          errorMessage: "Updates unavailable.", intervalMs: 60_000, heartbeatMs: 60_000,
        });
        expect(response.status).toBe(200);
        const reader = response.body?.getReader();
        if (!reader) throw new Error("Expected a readable event stream.");
        readers.push(reader);
      }
      const rejected = createJsonEventStream(new Request("http://localhost/api/world/stream"), {
        eventName: "world-update", getSnapshot: () => ({}), errorMessage: "Unavailable.",
      });
      expect(rejected.status).toBe(503);
      expect(rejected.headers.get("retry-after")).toBe("5");
    } finally {
      await Promise.all(readers.map((reader) => reader.cancel()));
    }

    const recovered = createJsonEventStream(new Request("http://localhost/api/world/stream"), {
      eventName: "world-update", getSnapshot: () => ({}), errorMessage: "Unavailable.",
    });
    expect(recovered.status).toBe(200);
    await recovered.body?.cancel();
  });
});
