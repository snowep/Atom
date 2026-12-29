import { afterEach, describe, expect, it, vi } from "vitest";
import { logEvent } from "@/server/logging";

describe("structured logging", () => {
  afterEach(() => vi.restoreAllMocks());

  it("emits JSON records with stable metadata", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    logEvent("info", "world.scheduler.started", { intervalMs: 60_000 });

    expect(info).toHaveBeenCalledOnce();
    const record = JSON.parse(String(info.mock.calls[0][0])) as Record<string, unknown>;
    expect(record).toMatchObject({
      level: "info",
      application: "atom",
      event: "world.scheduler.started",
      intervalMs: 60_000,
    });
    expect(typeof record.timestamp).toBe("string");
  });

  it("serializes error details as JSON", () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logEvent("error", "world.scheduler.tick_failed", {}, new Error("database unavailable"));

    const record = JSON.parse(String(errorLog.mock.calls[0][0])) as Record<string, unknown>;
    expect(record).toMatchObject({
      level: "error",
      event: "world.scheduler.tick_failed",
      errorName: "Error",
      errorMessage: "database unavailable",
    });
  });
});
