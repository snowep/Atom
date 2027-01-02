import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getWeaponDefinition, resolveWeaponAttackProfile, WEAPON_IDS } from "@/game/rules/combat/weapons";
import { rollDamageExpression } from "@/game/rules/combat/damage";
import { resolveD20Test } from "@/game/rules/d20";
import { getConditionEffects, getTargetAttackEffects } from "@/game/rules/conditions";
import type { DiceRollRecord } from "@/game/rules/dice/types";
import type { RandomSource } from "@/game/rules/dice/random";
import { getDatabase } from "@/server/db";
import {
  characterConditions, characterEncounterEvents, characterEncounters, characterHealth,
  characterHealthEvents, characterWorldStates, diceRolls, worlds,
  ruleChecks,
} from "@/server/db/schema";
import { getCharacterHealth } from "@/server/game/health";
import { getCharacterInventory } from "@/server/game/inventory";
import { loadCharacter } from "@/server/game/characters";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";
import { WORLD_ID } from "@/game/world/types";
import { advanceQuestProgressTx } from "@/server/game/quests";
import { grantExperienceTx } from "@/server/game/experience";

type GameDatabase = ReturnType<typeof getDatabase>;
type Tx = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

const LogEntrySchema = z.object({
  id: z.string().uuid(),
  round: z.number().int().min(1),
  actor: z.enum(["player", "enemy", "system"]),
  kind: z.enum(["initiative", "attack", "damage", "turn", "victory", "defeat"]),
  text: z.string().min(1).max(500),
  createdAt: z.string().datetime(),
}).strict();

const EncounterSnapshotSchema = z.object({
  id: z.string().uuid(),
  characterId: z.string().uuid(),
  locationId: z.string().min(1).max(80),
  status: z.enum(["active", "victory", "defeat", "retreated"]),
  round: z.number().int().min(1),
  activeActor: z.enum(["player", "enemy", "none"]),
  initiativeOrder: z.array(z.enum(["player", "enemy"])).length(2),
  initiative: z.object({ player: z.number().int(), enemy: z.number().int() }).strict(),
  player: z.object({
    name: z.string().min(1).max(40),
    hitPoints: z.number().int().min(0).max(100_000),
    maxHitPoints: z.number().int().min(1).max(100_000),
    armorClass: z.number().int().min(1).max(100),
    actionAvailable: z.boolean(),
    weaponId: z.enum(WEAPON_IDS),
    weaponName: z.string().min(1).max(80),
  }).strict(),
  enemy: z.object({
    id: z.string().min(1).max(80),
    name: z.string().min(1).max(80),
    hitPoints: z.number().int().min(0).max(100_000),
    maxHitPoints: z.number().int().min(1).max(100_000),
    armorClass: z.number().int().min(1).max(100),
    attackAbilityScore: z.number().int().min(1).max(30),
    attackDamage: z.string().min(1).max(80),
    defeated: z.boolean(),
  }).strict(),
  rewardCurrency: z.number().int().min(0).max(1_000_000),
  rewardExperience: z.number().int().min(0).max(1_000_000).default(0),
  victoryClockHour: z.number().int().min(0).nullable().default(null),
  log: z.array(LogEntrySchema).max(200),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).strict();
export type EncounterSnapshot = z.infer<typeof EncounterSnapshotSchema>;

export class EncounterError extends Error {
  constructor(message: string, readonly status = 409) {
    super(message);
    this.name = "EncounterError";
  }
}

const ENEMIES = {
  "loc-bamboo-grove": {
    id: "bamboo-grove-bandit", name: "Bamboo Grove Bandit", hitPoints: 14,
    armorClass: 12, attackAbilityScore: 13, attackDamage: "1d6+1",
    rewardCurrency: 15, rewardExperience: 25,
  },
  "loc-jade-river": {
    id: "jade-river-marauder", name: "Jade River Marauder", hitPoints: 18,
    armorClass: 13, attackAbilityScore: 14, attackDamage: "1d8+1",
    rewardCurrency: 25, rewardExperience: 40,
  },
  "loc-azure-peak": {
    id: "azure-peak-wolf", name: "Azure Peak Wolf", hitPoints: 12,
    armorClass: 13, attackAbilityScore: 15, attackDamage: "1d6+2",
    rewardCurrency: 20, rewardExperience: 35,
  },
} as const;

function parseSnapshot(payload: string): EncounterSnapshot {
  let value: unknown;
  try { value = JSON.parse(payload) as unknown; }
  catch { throw new Error("Stored encounter data is not valid JSON."); }
  const parsed = EncounterSnapshotSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored encounter data does not match its schema.");
  return parsed.data;
}

function persistSnapshot(tx: Tx, snapshot: EncounterSnapshot, now: Date): void {
  tx.update(characterEncounters).set({
    activeCharacterId: snapshot.status === "active" ? snapshot.characterId : null,
    status: snapshot.status,
    round: snapshot.round,
    activeActor: snapshot.activeActor,
    payload: JSON.stringify(snapshot),
    updatedAt: now,
  }).where(eq(characterEncounters.id, snapshot.id)).run();
}

function appendLog(snapshot: EncounterSnapshot, actor: "player" | "enemy" | "system", kind: z.infer<typeof LogEntrySchema>["kind"], text: string, now: Date): void {
  snapshot.log.push({ id: randomUUID(), round: snapshot.round, actor, kind, text, createdAt: now.toISOString() });
  if (snapshot.log.length > 200) snapshot.log.splice(0, snapshot.log.length - 200);
}

function saveRoll(tx: Tx, roll: DiceRollRecord): void {
  tx.insert(diceRolls).values({
    id: roll.id, expression: roll.expression, total: roll.total, rulesVersion: roll.rulesVersion,
    context: roll.context ? JSON.stringify(roll.context) : null,
    payload: JSON.stringify(roll), createdAt: new Date(roll.createdAt),
  }).run();
}

function saveDamageRoll(tx: Tx, roll: ReturnType<typeof rollDamageExpression>["roll"]): void {
  tx.insert(diceRolls).values({
    id: roll.id, expression: roll.expression, total: roll.total, rulesVersion: roll.rulesVersion,
    context: roll.context ? JSON.stringify(roll.context) : null,
    payload: JSON.stringify(roll), createdAt: new Date(roll.createdAt),
  }).run();
}

function saveEvent(tx: Tx, encounterId: string, actionId: string, eventType: string, payload: unknown, now: Date): void {
  tx.insert(characterEncounterEvents).values({
    id: randomUUID(), encounterId, actionId, eventType, payload: JSON.stringify(payload), createdAt: now,
  }).onConflictDoNothing().run();
}

function loadRow(characterId: string, db: GameDatabase) {
  return db.select().from(characterEncounters)
    .where(eq(characterEncounters.activeCharacterId, characterId)).get();
}

function snapshotForCharacter(characterId: string, db: GameDatabase): EncounterSnapshot | null {
  const row = loadRow(characterId, db);
  return row ? parseSnapshot(row.payload) : null;
}

function applyPlayerDamageTx(tx: Tx, characterId: string, amount: number, source: string, now: Date): number {
  const health = tx.select().from(characterHealth).where(eq(characterHealth.characterId, characterId)).get();
  if (!health) throw new EncounterError("Character health could not be loaded.", 404);
  const nextHp = Math.max(0, health.currentHitPoints - amount);
  tx.update(characterHealth).set({ currentHitPoints: nextHp, updatedAt: now })
    .where(eq(characterHealth.characterId, characterId)).run();
  const unconscious = tx.select().from(characterConditions).where(and(
    eq(characterConditions.characterId, characterId), eq(characterConditions.condition, "unconscious"),
  )).get();
  if (nextHp === 0 && !unconscious) {
    tx.insert(characterConditions).values({
      id: randomUUID(), characterId, condition: "unconscious", sourceActorId: null,
      remainingTurns: null, appliedAt: now,
    }).run();
  }
  const event = {
    id: randomUUID(), characterId, eventType: "damage", amount,
    appliedHpChange: nextHp - health.currentHitPoints,
    previousHitPoints: health.currentHitPoints, currentHitPoints: nextHp,
    hitDiceDelta: 0, remainingHitDice: health.hitDiceRemaining,
    source, roll: null, createdAt: now.toISOString(),
  };
  tx.insert(characterHealthEvents).values({
    id: event.id, characterId, eventType: event.eventType, amount,
    appliedHpChange: event.appliedHpChange, previousHitPoints: event.previousHitPoints,
    currentHitPoints: event.currentHitPoints, hitDiceDelta: 0,
    remainingHitDice: event.remainingHitDice, payload: JSON.stringify(event), createdAt: now,
  }).run();
  return nextHp;
}

function advancePlayerConditionsTx(tx: Tx, characterId: string): void {
  const conditions = tx.select().from(characterConditions).where(eq(characterConditions.characterId, characterId)).all();
  for (const condition of conditions) {
    if (condition.remainingTurns === null) continue;
    if (condition.remainingTurns <= 1) {
      tx.delete(characterConditions).where(eq(characterConditions.id, condition.id)).run();
    } else {
      tx.update(characterConditions).set({ remainingTurns: condition.remainingTurns - 1 })
        .where(eq(characterConditions.id, condition.id)).run();
    }
  }
}

function resolveEnemyTurnTx(tx: Tx, snapshot: EncounterSnapshot, randomSource: RandomSource | undefined, now: Date): void {
  if (snapshot.status !== "active" || snapshot.enemy.defeated) return;
  const conditions = tx.select().from(characterConditions)
    .where(eq(characterConditions.characterId, snapshot.characterId)).all()
    .map((row) => row.condition as Parameters<typeof getTargetAttackEffects>[0]["conditions"][number]);
  const targetEffects = getTargetAttackEffects({ conditions, attackRangeFeet: 5 });
  const attack = resolveD20Test({
    kind: "attack-roll", ability: "physicalPower",
    abilityScore: snapshot.enemy.attackAbilityScore, level: 1, proficient: true,
    targetNumber: snapshot.player.armorClass, mode: targetEffects.rollMode,
    context: { actorId: snapshot.enemy.id, purpose: "encounter-enemy-attack", source: snapshot.id },
  }, randomSource);
  saveRoll(tx, attack.roll);
  const hit = attack.success;
  const critical = attack.criticalHit || (targetEffects.criticalHitOnHit && hit);
  let damageTotal = 0;
  if (hit) {
    const damage = rollDamageExpression(snapshot.enemy.attackDamage, {
      critical, ...(randomSource ? { randomSource } : {}),
      context: { actorId: snapshot.enemy.id, purpose: "encounter-enemy-damage", source: snapshot.id },
    });
    saveDamageRoll(tx, damage.roll);
    damageTotal = damage.roll.total;
    snapshot.player.hitPoints = applyPlayerDamageTx(tx, snapshot.characterId, damageTotal, snapshot.enemy.name, now);
  }
  appendLog(snapshot, "enemy", "attack",
    hit ? snapshot.enemy.name + " hits for " + damageTotal + " damage." : snapshot.enemy.name + " misses (attack " + attack.total + ").", now);
  if (snapshot.player.hitPoints === 0) {
    snapshot.status = "defeat";
    snapshot.activeActor = "none";
    appendLog(snapshot, "system", "defeat", "You have been defeated. Your journey ends here for now.", now);
  }
}

export function getActiveEncounter(characterId: string, db: GameDatabase = getDatabase()): EncounterSnapshot | null {
  return snapshotForCharacter(characterId, db);
}

export function getLatestEncounter(characterId: string, db: GameDatabase = getDatabase()): EncounterSnapshot | null {
  const row = db.select().from(characterEncounters).where(eq(characterEncounters.characterId, characterId))
    .orderBy(desc(characterEncounters.createdAt)).limit(1).get();
  return row ? parseSnapshot(row.payload) : null;
}

function findEncounterAction(characterId: string, actionId: string, db: GameDatabase): EncounterSnapshot | null {
  const rows = db.select().from(characterEncounters).where(eq(characterEncounters.characterId, characterId))
    .orderBy(desc(characterEncounters.createdAt)).limit(50).all();
  for (const row of rows) {
    const event = db.select().from(characterEncounterEvents).where(and(
      eq(characterEncounterEvents.encounterId, row.id), eq(characterEncounterEvents.actionId, actionId),
    )).get();
    if (event) return parseSnapshot(row.payload);
  }
  return null;
}

export function validateEncounterStart(
  characterId: string,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): {
  character: NonNullable<ReturnType<typeof loadCharacter>>;
  world: ReturnType<typeof getPlayerWorldSnapshot>;
  enemy: (typeof ENEMIES)[keyof typeof ENEMIES];
  inventory: ReturnType<typeof getCharacterInventory>;
  equipped: NonNullable<ReturnType<typeof getCharacterInventory>["items"][number]>;
  health: ReturnType<typeof getCharacterHealth>;
  recentVictoryCount: number;
} {
  const previous = getLatestEncounter(characterId, db);
  if (previous?.status === "defeat" && now.getTime() - new Date(previous.updatedAt).getTime() < 60_000) {
    throw new EncounterError("You must recover and wait 60 seconds before another encounter.", 409);
  }
  const character = loadCharacter(characterId, db);
  if (!character) throw new EncounterError("Character was not found.", 404);
  const world = getPlayerWorldSnapshot(characterId, db, now);
  const enemy = ENEMIES[world.player.locationId as keyof typeof ENEMIES];
  if (!enemy) {
    throw new EncounterError("No hostile encounter is available at this location. Explore the Whispering Bamboo Grove, Jade River Crossing, or Azure Peak.", 409);
  }
  const inventory = getCharacterInventory(characterId, db);
  const equipped = inventory.items.find((item) => item.equippedSlot === "main-hand" && item.item.weaponId);
  if (!equipped?.item.weaponId) throw new EncounterError("Equip a weapon in the main-hand slot before starting combat.", 409);
  if (getWeaponDefinition(equipped.item.weaponId).properties.includes("two-handed") &&
      inventory.items.some((item) => item.equippedSlot === "off-hand" && item.item.kind === "shield")) {
    throw new EncounterError("Unequip the shield before using this two-handed weapon.", 409);
  }
  const recentVictories = listEncounterHistory(characterId, 100, db).filter((encounter) =>
    encounter.status === "victory" && encounter.enemy.id === enemy.id
    && encounter.victoryClockHour !== null && world.world.clockHour - encounter.victoryClockHour < 168,
  );
  const latestVictory = recentVictories.map((encounter) => encounter.victoryClockHour ?? -1)
    .reduce((latest, clockHour) => Math.max(latest, clockHour), -1);
  if (latestVictory >= 0 && world.world.clockHour - latestVictory < 6) {
    throw new EncounterError("This area needs 6 world hours to recover after your last victory.", 409);
  }
  const health = getCharacterHealth(characterId, db);
  if (health.currentHitPoints === 0) throw new EncounterError("Recover above 0 HP before entering combat.", 409);
  return { character, world, enemy, inventory, equipped, health, recentVictoryCount: recentVictories.length };
}

export function startEncounter(
  characterId: string,
  db: GameDatabase = getDatabase(),
  randomSource?: RandomSource,
  now = new Date(),
): EncounterSnapshot {
  const existing = snapshotForCharacter(characterId, db);
  if (existing) return existing;
  const { character, world, enemy, inventory, equipped, health, recentVictoryCount } =
    validateEncounterStart(characterId, db, now);
  const rewardScale = Math.max(0.1, 1 / (1 + recentVictoryCount));
  const playerInitiativeRoll = resolveD20Test({
    kind: "ability-check", ability: "agility", abilityScore: character.abilityScores.agility,
    level: character.level, targetNumber: 1,
    context: { actorId: characterId, purpose: "encounter-initiative", source: "player" },
  }, randomSource);
  const enemyInitiativeRoll = resolveD20Test({
    kind: "ability-check", ability: "agility", abilityScore: 12,
    level: 1, targetNumber: 1,
    context: { actorId: enemy.id, purpose: "encounter-initiative", source: "enemy" },
  }, randomSource);
  const playerInitiative = playerInitiativeRoll.total;
  const enemyInitiative = enemyInitiativeRoll.total;
  const initiativeOrder: Array<"player" | "enemy"> = playerInitiative >= enemyInitiative ? ["player", "enemy"] : ["enemy", "player"];
  const nowIso = now.toISOString();
  const id = randomUUID();
  const snapshot = EncounterSnapshotSchema.parse({
    id, characterId, locationId: world.player.locationId, status: "active", round: 1,
    activeActor: initiativeOrder[0], initiativeOrder,
    initiative: { player: playerInitiative, enemy: enemyInitiative },
    player: {
      name: character.name, hitPoints: health.currentHitPoints, maxHitPoints: health.maxHitPoints,
      armorClass: inventory.armorClass, actionAvailable: true,
      weaponId: equipped.item.weaponId, weaponName: equipped.item.name,
    },
    enemy: {
      id: enemy.id, name: enemy.name, hitPoints: enemy.hitPoints, maxHitPoints: enemy.hitPoints,
      armorClass: enemy.armorClass, attackAbilityScore: enemy.attackAbilityScore,
      attackDamage: enemy.attackDamage, defeated: false,
    },
    rewardCurrency: enemy.rewardCurrency === 0 ? 0 : Math.max(1, Math.floor(enemy.rewardCurrency * rewardScale)),
    rewardExperience: enemy.rewardExperience === 0 ? 0 : Math.max(1, Math.floor(enemy.rewardExperience * rewardScale)),
    victoryClockHour: null,
    log: [], createdAt: nowIso, updatedAt: nowIso,
  });
  appendLog(snapshot, "system", "initiative",
    "Initiative: " + character.name + " " + playerInitiative + ", " + enemy.name + " " + enemyInitiative + ".", now);
  db.transaction((tx) => {
    saveRoll(tx, playerInitiativeRoll.roll);
    saveRoll(tx, enemyInitiativeRoll.roll);
    tx.insert(characterEncounters).values({
      id, characterId, activeCharacterId: characterId, locationId: snapshot.locationId,
      status: "active", round: 1, activeActor: snapshot.activeActor,
      payload: JSON.stringify(snapshot), createdAt: now, updatedAt: now,
    }).run();
    saveEvent(tx, id, "start-" + id, "started", { initiative: snapshot.initiative, order: initiativeOrder }, now);
    if (snapshot.activeActor === "enemy") {
      resolveEnemyTurnTx(tx, snapshot, randomSource, now);
      if (snapshot.status === "active") snapshot.activeActor = "player";
    }
    snapshot.updatedAt = now.toISOString();
    persistSnapshot(tx, snapshot, now);
  });
  return snapshot;
}

export function attackEncounter(
  characterId: string,
  actionId: string,
  db: GameDatabase = getDatabase(),
  randomSource?: RandomSource,
  now = new Date(),
): EncounterSnapshot {
  z.string().uuid().parse(actionId);
  const replay = findEncounterAction(characterId, actionId, db);
  if (replay) return replay;
  const snapshot = snapshotForCharacter(characterId, db);
  if (!snapshot) throw new EncounterError("There is no active encounter.", 404);
  if (snapshot.status !== "active" || snapshot.activeActor !== "player") throw new EncounterError("It is not the player's turn.");
  if (!snapshot.player.actionAvailable) throw new EncounterError("The Action has already been used this turn.");
  const character = loadCharacter(characterId, db);
  if (!character) throw new EncounterError("Character was not found.", 404);
  const weapon = getWeaponDefinition(snapshot.player.weaponId);
  const inventory = getCharacterInventory(characterId, db);
  if (weapon.properties.includes("two-handed") &&
      inventory.items.some((item) => item.equippedSlot === "off-hand" && item.item.kind === "shield")) {
    throw new EncounterError("Unequip the shield before using this two-handed weapon.", 409);
  }
  const profile = resolveWeaponAttackProfile(weapon, weapon.properties.includes("two-handed") ? "two-handed" : "one-handed", 5);
  const conditions = db.select().from(characterConditions).where(eq(characterConditions.characterId, characterId)).all()
    .map((row) => row.condition as Parameters<typeof getConditionEffects>[0][number]);
  const effects = getConditionEffects(conditions, "attack-roll", weapon.attackAbility);
  if (!effects.canAct) throw new EncounterError("Your current condition prevents you from attacking.");
  const eventId = randomUUID();
  const attack = resolveD20Test({
    kind: "attack-roll", ability: weapon.attackAbility,
    abilityScore: character.abilityScores[weapon.attackAbility], level: character.level,
    proficient: character.weaponProficiencies.includes(weapon.proficiencyKey),
    targetNumber: snapshot.enemy.armorClass, mode: effects.rollMode,
    context: { actorId: characterId, eventId, purpose: "encounter-player-attack", source: weapon.id },
  }, randomSource);
  let damageTotal = 0;
  let damageRoll: ReturnType<typeof rollDamageExpression> | null = null;
  if (attack.success) {
    const modifier = attack.abilityModifier;
    const expression = profile.damageExpression + (modifier > 0 ? "+" + modifier : modifier < 0 ? String(modifier) : "");
    damageRoll = rollDamageExpression(expression, {
      critical: attack.criticalHit, ...(randomSource ? { randomSource } : {}),
      context: { actorId: characterId, eventId, purpose: "encounter-player-damage", source: weapon.id },
    });
    damageTotal = damageRoll.roll.total;
  }
  const nowIso = now.toISOString();
  db.transaction((tx) => {
    const currentRow = tx.select().from(characterEncounters).where(eq(characterEncounters.id, snapshot.id)).get();
    if (!currentRow) throw new EncounterError("Encounter was not found.", 404);
    const current = parseSnapshot(currentRow.payload);
    if (current.status !== "active" || current.activeActor !== "player" || !current.player.actionAvailable) {
      throw new EncounterError("The encounter turn has already changed.");
    }
    tx.insert(diceRolls).values({
      id: attack.roll.id, expression: attack.roll.expression, total: attack.roll.total,
      rulesVersion: attack.roll.rulesVersion, context: attack.roll.context ? JSON.stringify(attack.roll.context) : null,
      payload: JSON.stringify(attack.roll), createdAt: new Date(attack.roll.createdAt),
    }).run();
    if (damageRoll) saveDamageRoll(tx, damageRoll.roll);
    tx.insert(ruleChecks).values({
      id: eventId, characterId, rollId: attack.roll.id, kind: "attack-roll",
      targetNumber: snapshot.enemy.armorClass, total: attack.total, success: attack.success,
      payload: JSON.stringify({ attack, weaponId: weapon.id, damage: damageRoll }), createdAt: now,
    }).run();
    current.player.actionAvailable = false;
    if (attack.success) {
      current.enemy.hitPoints = Math.max(0, current.enemy.hitPoints - damageTotal);
      appendLog(current, "player", "attack", "You hit " + current.enemy.name + " with " + weapon.name + ".", now);
      appendLog(current, "player", "damage", "You deal " + damageTotal + " damage" + (attack.criticalHit ? " (critical hit)." : "."), now);
    } else {
      appendLog(current, "player", "attack", "Your attack misses " + current.enemy.name + " (roll " + attack.total + ").", now);
    }
    if (current.enemy.hitPoints === 0) {
      current.enemy.defeated = true;
      current.status = "victory";
      current.victoryClockHour = tx.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get()?.clockHour ?? null;
      current.activeActor = "none";
      tx.update(characterWorldStates).set({ currency: (tx.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get()?.currency ?? 0) + current.rewardCurrency, updatedAt: now })
        .where(eq(characterWorldStates.characterId, characterId)).run();
      grantExperienceTx(tx, {
        characterId,
        eventId: "encounter:" + current.id,
        amount: current.rewardExperience,
        source: "combat",
      }, now);
      appendLog(current, "system", "victory",
        "Victory. You receive " + current.rewardCurrency + " copper and " + current.rewardExperience + " XP.", now);
      advanceQuestProgressTx(tx, characterId, { type: "defeat", enemyId: current.enemy.id, quantity: 1 }, now);
    }
    current.updatedAt = nowIso;
    saveEvent(tx, current.id, actionId, "player-attack", { attack, damage: damageRoll, damageTotal }, now);
    persistSnapshot(tx, current, now);
  });
  return snapshotForCharacter(characterId, db) ?? parseSnapshot(db.select().from(characterEncounters).where(eq(characterEncounters.id, snapshot.id)).get()!.payload);
}

export function endEncounterTurn(
  characterId: string,
  actionId: string,
  db: GameDatabase = getDatabase(),
  randomSource?: RandomSource,
  now = new Date(),
): EncounterSnapshot {
  z.string().uuid().parse(actionId);
  const replay = findEncounterAction(characterId, actionId, db);
  if (replay) return replay;
  const snapshot = snapshotForCharacter(characterId, db);
  if (!snapshot) throw new EncounterError("There is no active encounter.", 404);
  if (snapshot.status !== "active" || snapshot.activeActor !== "player") throw new EncounterError("It is not the player's turn.");
  db.transaction((tx) => {
    const row = tx.select().from(characterEncounters).where(eq(characterEncounters.id, snapshot.id)).get();
    if (!row) throw new EncounterError("Encounter was not found.", 404);
    const current = parseSnapshot(row.payload);
    if (current.status !== "active" || current.activeActor !== "player") throw new EncounterError("The encounter turn has already changed.");
    appendLog(current, "player", "turn", "You end your turn.", now);
    current.activeActor = "enemy";
    resolveEnemyTurnTx(tx, current, randomSource, now);
    if (current.status === "active") {
      advancePlayerConditionsTx(tx, characterId);
      current.round += 1;
      current.activeActor = "player";
      current.player.actionAvailable = true;
      appendLog(current, "system", "turn", "Round " + current.round + " begins.", now);
    }
    current.updatedAt = now.toISOString();
    saveEvent(tx, current.id, actionId, "end-turn", { round: current.round, status: current.status }, now);
    persistSnapshot(tx, current, now);
  });
  return snapshotForCharacter(characterId, db) ?? parseSnapshot(db.select().from(characterEncounters).where(eq(characterEncounters.id, snapshot.id)).get()!.payload);
}

export function listEncounterHistory(characterId: string, limit = 20, db: GameDatabase = getDatabase()): EncounterSnapshot[] {
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  return db.select().from(characterEncounters).where(eq(characterEncounters.characterId, characterId))
    .orderBy(desc(characterEncounters.createdAt)).limit(safeLimit).all().map((row) => parseSnapshot(row.payload));
}
