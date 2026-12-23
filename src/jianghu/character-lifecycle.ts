export const GAME_TIME_SCALE = 3;
export const GAME_MINUTES_PER_HOUR = 60;
export const GAME_HOURS_PER_DAY = 24;
export const GAME_MINUTES_PER_DAY = GAME_MINUTES_PER_HOUR * GAME_HOURS_PER_DAY;
export const GAME_DAYS_PER_YEAR = 365;
export const GAME_MINUTES_PER_YEAR = GAME_MINUTES_PER_DAY * GAME_DAYS_PER_YEAR;
export const DEFAULT_PLAYER_AGE_YEARS = 18;
export const DEATH_SAVE_FAILURE_LIMIT = 3;
export const DEATH_SAVE_SUCCESS_LIMIT = 3;

export type GameCalendar = {
  /** Whole in-game minutes elapsed since the world epoch. */
  gameMinute: number;
  /** Scaled milliseconds carried forward until they form another game minute. */
  remainderMilliseconds: number;
};

export type LifeStage = "juvenile" | "young-adult" | "adult" | "mature" | "elder" | "venerable";
export type DeathCause = "old_age" | "sickness" | "combat";
export type HeldPathReference = {
  kind: "class" | "profession";
  id: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
};

export type CharacterDeath = {
  cause: DeathCause;
  gameMinute: number;
  releasedPaths: HeldPathReference[];
};

export type SicknessCondition = {
  id: string;
  onsetGameMinute: number;
  /** Null means the illness is not currently fatal under its authored rules. */
  fatalAtGameMinute: number | null;
  severity: 1 | 2 | 3 | 4 | 5;
};

export type DeathSavingState = { successes: number; failures: number };
export type CharacterLifeState = {
  characterId: string;
  birthGameMinute: number;
  naturalLifespanYears: number;
  status: "alive" | "dying" | "stabilized" | "dead";
  sickness: SicknessCondition | null;
  deathSaves: DeathSavingState | null;
  death: CharacterDeath | null;
  heldPaths: HeldPathReference[];
};

export type SuccessionQuestAvailableEvent = {
  id: string;
  kind: "legendary-successor-quest.available";
  sourceCharacterId: string;
  legendaryClassId: string;
  questId: string;
  rewardId: string;
  availableAtGameMinute: number;
};

export type NaturalDeathResolution = {
  life: CharacterLifeState;
  death: CharacterDeath | null;
  events: SuccessionQuestAvailableEvent[];
};

function assertNonNegativeSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${label} must be a non-negative safe integer.`);
}

export function createGameCalendar(gameMinute = 0): GameCalendar {
  assertNonNegativeSafeInteger(gameMinute, "Game minute");
  return { gameMinute, remainderMilliseconds: 0 };
}

/**
 * Converts elapsed real milliseconds into game minutes at a caller-supplied integer rate (3x by default).
 * The caller supplies elapsed time; this pure function never reads the system clock.
 */
export function advanceCalendarByRealMilliseconds(
  calendar: GameCalendar,
  elapsedRealMilliseconds: number,
  gameMinutesPerRealMinute = GAME_TIME_SCALE,
): GameCalendar {
  assertNonNegativeSafeInteger(calendar.gameMinute, "Game minute");
  assertNonNegativeSafeInteger(calendar.remainderMilliseconds, "Calendar remainder");
  assertNonNegativeSafeInteger(elapsedRealMilliseconds, "Elapsed real milliseconds");
  if (!Number.isSafeInteger(gameMinutesPerRealMinute) || gameMinutesPerRealMinute <= 0) {
    throw new Error("Game minutes per real minute must be a positive safe integer.");
  }
  if (calendar.remainderMilliseconds >= 60_000) throw new Error("Calendar remainder must be below one game minute.");

  const scaledMilliseconds = BigInt(elapsedRealMilliseconds) * BigInt(gameMinutesPerRealMinute) + BigInt(calendar.remainderMilliseconds);
  const addedMinutes = scaledMilliseconds / BigInt(60_000);
  const remainderMilliseconds = Number(scaledMilliseconds % BigInt(60_000));
  const gameMinute = BigInt(calendar.gameMinute) + addedMinutes;
  if (gameMinute > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Game calendar exceeded its supported range.");
  return { gameMinute: Number(gameMinute), remainderMilliseconds };
}

export function getCharacterAgeYears(birthGameMinute: number, currentGameMinute: number): number {
  if (!Number.isSafeInteger(birthGameMinute)) throw new Error("Birth game minute must be a safe integer.");
  assertNonNegativeSafeInteger(currentGameMinute, "Current game minute");
  const elapsedGameMinutes = currentGameMinute - birthGameMinute;
  if (!Number.isSafeInteger(elapsedGameMinutes) || elapsedGameMinutes < 0) {
    throw new Error("Current game time cannot precede character birth.");
  }
  return Math.floor(elapsedGameMinutes / GAME_MINUTES_PER_YEAR);
}

export function getLifeStage(ageYears: number): LifeStage {
  if (!Number.isSafeInteger(ageYears) || ageYears < 0) throw new Error("Character age must be a non-negative integer.");
  if (ageYears < 16) return "juvenile";
  if (ageYears < 30) return "young-adult";
  if (ageYears < 50) return "adult";
  if (ageYears < 70) return "mature";
  if (ageYears < 85) return "elder";
  return "venerable";
}

export function createCharacterLife(
  characterId: string,
  birthGameMinute: number,
  naturalLifespanYears: number,
  heldPaths: readonly HeldPathReference[] = [],
): CharacterLifeState {
  if (!characterId.trim()) throw new Error("Character ID is required.");
  if (!Number.isSafeInteger(birthGameMinute)) throw new Error("Birth game minute must be a safe integer.");
  if (!Number.isSafeInteger(naturalLifespanYears) || naturalLifespanYears < 1) {
    throw new Error("Natural lifespan must be a positive integer.");
  }
  return {
    characterId,
    birthGameMinute,
    naturalLifespanYears,
    status: "alive",
    sickness: null,
    deathSaves: null,
    death: null,
    heldPaths: heldPaths.map((path) => ({ ...path })),
  };
}

export function contractSickness(life: CharacterLifeState, sickness: SicknessCondition): CharacterLifeState {
  if (life.status !== "alive") throw new Error("Only a living character can contract a sickness.");
  if (!sickness.id.trim()) throw new Error("Sickness ID is required.");
  assertNonNegativeSafeInteger(sickness.onsetGameMinute, "Sickness onset");
  if (sickness.fatalAtGameMinute !== null) {
    assertNonNegativeSafeInteger(sickness.fatalAtGameMinute, "Sickness fatal tick");
    if (sickness.fatalAtGameMinute < sickness.onsetGameMinute) throw new Error("Sickness cannot become fatal before its onset.");
  }
  return { ...life, sickness: { ...sickness } };
}

export function treatSickness(life: CharacterLifeState): CharacterLifeState {
  if (life.status !== "alive" && life.status !== "stabilized") throw new Error("Only a living character can receive sickness treatment.");
  return { ...life, sickness: null };
}

export function startDeathSaving(life: CharacterLifeState): CharacterLifeState {
  if (life.status !== "alive") throw new Error("Death saving can only begin for a living character.");
  return { ...life, status: "dying", deathSaves: { successes: 0, failures: 0 } };
}

export function resolveDeathSavingThrow(
  life: CharacterLifeState,
  result: "success" | "failure",
  currentGameMinute: number,
): CharacterLifeState {
  if (life.status !== "dying" || !life.deathSaves) throw new Error("Character is not making death-saving throws.");
  assertNonNegativeSafeInteger(currentGameMinute, "Current game minute");
  const deathSaves = {
    successes: life.deathSaves.successes + (result === "success" ? 1 : 0),
    failures: life.deathSaves.failures + (result === "failure" ? 1 : 0),
  };

  if (deathSaves.failures >= DEATH_SAVE_FAILURE_LIMIT) {
    return { ...life, status: "dead", deathSaves: null, death: { cause: "combat", gameMinute: currentGameMinute, releasedPaths: life.heldPaths.map((path) => ({ ...path })) } };
  }
  if (deathSaves.successes >= DEATH_SAVE_SUCCESS_LIMIT) {
    return { ...life, status: "stabilized", deathSaves: null };
  }
  return { ...life, deathSaves };
}

/**
 * Natural death is resolved before actions at the supplied game tick.
 * Only a natural death of a legendary-class holder emits a succession quest event.
 * This deliberately does not implement unique title ownership or title UI.
 */
export function resolveNaturalDeath(
  life: CharacterLifeState,
  currentGameMinute: number,
  legendaryClassId?: string,
  classRarity?: "common" | "rare" | "epic" | "legendary",
): NaturalDeathResolution {
  assertNonNegativeSafeInteger(currentGameMinute, "Current game minute");
  if (life.status === "dead") return { life, death: life.death, events: [] };
  if (life.status === "dying") return { life, death: null, events: [] };
  if (currentGameMinute < life.birthGameMinute) throw new Error("Current game time cannot precede character birth.");

  const ageYears = getCharacterAgeYears(life.birthGameMinute, currentGameMinute);
  const cause: DeathCause | null =
    life.sickness?.fatalAtGameMinute !== null && life.sickness?.fatalAtGameMinute !== undefined && currentGameMinute >= life.sickness.fatalAtGameMinute
      ? "sickness"
      : ageYears >= life.naturalLifespanYears
        ? "old_age"
        : null;

  if (!cause) return { life, death: null, events: [] };

  const death = { cause, gameMinute: currentGameMinute, releasedPaths: life.heldPaths.map((path) => ({ ...path })) };
  const deceased = { ...life, status: "dead" as const, sickness: null, deathSaves: null, death };
  const events: SuccessionQuestAvailableEvent[] =
    classRarity === "legendary" && legendaryClassId
      ? [{
          id: `succession-available:${life.characterId}:${legendaryClassId}:${currentGameMinute}`,
          kind: "legendary-successor-quest.available",
          sourceCharacterId: life.characterId,
          legendaryClassId,
          questId: `successor:${legendaryClassId}:${life.characterId}`,
          rewardId: `descendant-of:${legendaryClassId}`,
          availableAtGameMinute: currentGameMinute,
        }]
      : [];
  return { life: deceased, death, events };
}

export function reviveStabilizedCharacter(life: CharacterLifeState): CharacterLifeState {
  if (life.status !== "stabilized") throw new Error("Only a stabilized character can be revived.");
  return { ...life, status: "alive" };
}

export function canCharacterTakeActions(life: CharacterLifeState): boolean {
  return life.status === "alive";
}

/**
 * Converts permanent-death path releases into global reducer events.
 * The caller supplies the next authoritative sequence and persists these
 * alongside the death event so rarity capacity is freed across the shared world.
 */
export type PathReleaseWorldEvent = {
  id: string;
  sequence: number;
  tick: number;
  scope: "global";
  actorId: string;
  type: "path.released";
  data: { pathKind: "class" | "profession"; pathId: string; characterId: string };
};

export function createPathReleaseWorldEvents(
  characterId: string,
  death: CharacterDeath,
  actorId: string,
  firstSequence: number,
): PathReleaseWorldEvent[] {
  if (!characterId.trim() || !actorId.trim()) throw new Error("Character and actor IDs are required.");
  if (!Number.isSafeInteger(firstSequence) || firstSequence < 1) throw new Error("First world event sequence must be a positive safe integer.");
  return death.releasedPaths.map((path, index) => ({
    id: `path-release:${characterId}:${path.kind}:${path.id}:${death.gameMinute}`,
    sequence: firstSequence + index,
    tick: death.gameMinute,
    scope: "global" as const,
    actorId,
    type: "path.released" as const,
    data: { pathKind: path.kind, pathId: path.id, characterId },
  }));
}
