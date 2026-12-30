import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDatabase, getDatabase } from "@/server/db";
import { createCharacter, loadCharacter } from "@/server/game/characters";
import { getCharacterHealth } from "@/server/game/health";
import { grantExperience } from "@/server/game/experience";
import { experienceEvents } from "@/server/db/schema";
import { ExperienceEventConflictError } from "@/server/game/experience";

let dataDirectory = "";
beforeEach(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-experience-reward-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterEach(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("authoritative gameplay experience rewards", () => {
  it("applies level-up progression once and records an idempotent reward event", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Experience Reward Tester" }, db);
    const initialHealth = getCharacterHealth(character.id, db);

    const reward = grantExperience({
      characterId: character.id,
      eventId: "combat:test-encounter",
      amount: 300,
      source: "combat",
    }, db, new Date("2026-12-30T09:00:00.000Z"));

    expect(reward).toMatchObject({
      grantedAmount: 300,
      previousLevel: 1,
      levelsGained: 1,
      duplicate: false,
    });
    expect(reward.character).toMatchObject({ experience: 300, level: 2 });
    const leveledHealth = getCharacterHealth(character.id, db);
    expect(leveledHealth.maxHitPoints).toBeGreaterThanOrEqual(initialHealth.maxHitPoints);
    expect(leveledHealth.hitDiceRemaining).toBe(2);
    expect(db.select().from(experienceEvents)
      .where(eq(experienceEvents.eventId, "combat:test-encounter")).get()).toMatchObject({
      characterId: character.id, amount: 300, source: "combat",
    });

    const replay = grantExperience({
      characterId: character.id,
      eventId: "combat:test-encounter",
      amount: 300,
      source: "combat",
    }, db);
    expect(replay.duplicate).toBe(true);
    expect(loadCharacter(character.id, db)).toMatchObject({ experience: 300, level: 2 });
    expect(() => grantExperience({
      characterId: character.id,
      eventId: "combat:test-encounter",
      amount: 301,
      source: "combat",
    }, db)).toThrow(ExperienceEventConflictError);
  });
});
