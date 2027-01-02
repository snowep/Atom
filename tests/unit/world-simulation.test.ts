import { describe, expect, it } from "vitest";
import {
  calculateMarketPrice,
  deterministicInt,
  getOfflineAdvanceHours,
  getWorldClockLabel,
  moveMarketDemandTowardSupply,
  selectScheduledAction,
} from "@/game/world/simulation";
import { WorldNpcStateSchema } from "@/game/world/types";

const npcState = WorldNpcStateSchema.parse({
  schemaVersion: 1,
  personality: { courage: 50, diligence: 70, sociability: 60, ambition: 40 },
  needs: { fatigue: 10, hunger: 10, qi: 50, wealth: 20 },
  goal: { kind: "gather", description: "Gather herbs", targetLocationId: "grove", progress: 0 },
  schedule: [
    { hour: 8, action: "work" },
    { hour: 22, action: "rest" },
  ],
  inventory: {},
  skills: { profession: 0, martial: 0 },
  factionId: null,
});

describe("living-world deterministic simulation rules", () => {
  it("caps offline catch-up at 72 hours and ignores future timestamps", () => {
    const start = new Date("2026-12-28T00:00:00.000Z");
    expect(getOfflineAdvanceHours(start, new Date(start.getTime() + 100 * 60 * 60 * 1000)))
      .toEqual({ hours: 72, skippedHours: 28 });
    expect(getOfflineAdvanceHours(start, new Date(start.getTime() - 60_000)))
      .toEqual({ hours: 0, skippedHours: 0 });
  });

  it("resolves the NPC schedule before utility fallback needs", () => {
    expect(selectScheduledAction(npcState, 8)).toBe("work");
    expect(selectScheduledAction(npcState, 22)).toBe("rest");
    const tired = WorldNpcStateSchema.parse({
      ...npcState,
      needs: { ...npcState.needs, fatigue: 90 },
    });
    expect(selectScheduledAction(tired, 10)).toBe("rest");
    expect(selectScheduledAction(npcState, 10)).toBe("gather");

    const hungry = WorldNpcStateSchema.parse({
      ...npcState,
      needs: { ...npcState.needs, hunger: 92 },
    });
    expect(selectScheduledAction(hungry, 10)).toBe("eat");
  });

  it("produces reproducible bounded world random values", () => {
    expect(deterministicInt("seed-a", "tick:12:npc:1", 1, 20))
      .toBe(deterministicInt("seed-a", "tick:12:npc:1", 1, 20));
    expect(deterministicInt("seed-a", "tick:12:npc:1", 1, 20)).not.toBe(
      deterministicInt("seed-b", "tick:12:npc:1", 1, 20),
    );
    expect(deterministicInt("seed-a", "fixed", 4, 4)).toBe(4);
  });

  it("moves market price with supply and demand inside bounded limits", () => {
    expect(calculateMarketPrice(10, 20, 10)).toBe(5);
    expect(calculateMarketPrice(10, 10, 20)).toBe(20);
    expect(calculateMarketPrice(10, 1, 1000)).toBe(25);
    expect(() => calculateMarketPrice(0, 1, 1)).toThrow(RangeError);
  });

  it("formats absolute world hours into day and hour labels", () => {
    expect(getWorldClockLabel(0)).toBe("Day 1 · 00:00");
    expect(getWorldClockLabel(25)).toBe("Day 2 · 01:00");
    expect(() => getWorldClockLabel(-1)).toThrow(RangeError);
  });
  it("moves demand gradually back toward local supply", () => {
    expect(moveMarketDemandTowardSupply(12, 8)).toBe(11);
    expect(moveMarketDemandTowardSupply(4, 8)).toBe(5);
    expect(moveMarketDemandTowardSupply(8, 8)).toBe(8);
    expect(() => moveMarketDemandTowardSupply(0, 1)).toThrow(RangeError);
  });

});
