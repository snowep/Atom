import { GAME_MINUTES_PER_YEAR, getCharacterAgeYears, getLifeStage, type LifeStage } from "@/jianghu/character-lifecycle";
import { catchUpLivingWorld, type LivingWorldState } from "@/jianghu/living-world";
import type { Save } from "@/jianghu/engine";

const LIFE_STAGE_BOUNDARIES: ReadonlyArray<{ ageYears: number; stage: LifeStage; label: string }> = [
  { ageYears: 16, stage: "young-adult", label: "Young adult" },
  { ageYears: 30, stage: "adult", label: "Adult" },
  { ageYears: 50, stage: "mature", label: "Mature" },
  { ageYears: 70, stage: "elder", label: "Elder" },
  { ageYears: 85, stage: "venerable", label: "Venerable" },
];

export function applyLivingWorldState(save: Save, world: LivingWorldState, previous: LivingWorldState): Save {
  const previousMinute = Math.max(save.birthGameMinute, Math.min(previous.worldMinute, world.worldMinute));
  const previousAge = getCharacterAgeYears(save.birthGameMinute, previousMinute);
  const currentAge = getCharacterAgeYears(save.birthGameMinute, world.worldMinute);
  const lifeStage = getLifeStage(currentAge);
  const existingJournalIds = new Set(save.journal.map((entry) => entry.id));
  const lifeStageJournal = LIFE_STAGE_BOUNDARIES
    .filter((boundary) => previousAge < boundary.ageYears && currentAge >= boundary.ageYears)
    .filter((boundary) => !existingJournalIds.has("life-stage:" + save.birthGameMinute + ":" + boundary.ageYears))
    .map((boundary) => {
      const boundaryMinute = save.birthGameMinute + boundary.ageYears * GAME_MINUTES_PER_YEAR;
      return {
        id: "life-stage:" + save.birthGameMinute + ":" + boundary.ageYears,
        day: Math.floor(boundaryMinute / 1440) + 1,
        title: "Life stage · " + boundary.label,
        text: "You have reached age " + boundary.ageYears + " and entered the " + boundary.label.toLowerCase() + " stage.",
      };
    });
  const known = new Set(previous.events.map((event) => event.id));
  const newEvents = world.events.filter((event) => !known.has(event.id));
  const titles: Record<string, string> = {
    "combat.idle-damage": "Combat · unattended strike",
    "threat.advanced": "World threat advanced",
    "settlement.attacked": "Settlement attacked",
    "npc.killed": "NPC death",
    "npc.missing": "NPC missing",
    "npc.returned": "NPC returned",
    "actor.injured": "NPC injured",
    "actor.fled": "Living entity fled",
    "quest.branch-changed": "Quest branch changed",
  };
  const chronicleEvents = newEvents.filter((event) => ["combat.idle-damage","settlement.attacked","npc.killed","npc.missing","npc.returned","actor.injured","actor.killed","quest.branch-changed","actor.fled"].includes(event.kind));
  const journal = chronicleEvents.map((event) => ({
    id: "living-world:" + event.id,
    day: Math.floor(event.minute / 1440) + 1,
    title: titles[event.kind] ?? "World event",
    text: event.summary,
  }));
  const flags = [...save.flags];
  const progress = { ...save.progress };
  if (world.npcStatus.lin === "dead" && !flags.includes("lin-rescued") && progress.herbalist) {
    progress.herbalist = "loss";
    flags.push("lin-died-before-rescue");
  }
  for (const event of newEvents) {
    if (event.kind === "npc.killed") flags.push("npc-dead:" + event.targetId);
    if (event.kind === "npc.missing") flags.push("npc-missing:" + event.targetId);
    if (event.kind === "settlement.attacked") flags.push("settlement-attacked:" + event.targetId);
    if (event.kind === "quest.branch-changed") flags.push("world-quest-branch:" + event.targetId + ":" + world.questBranches[event.targetId]);
  }
  return {
    ...save,
    progress,
    livingWorld: world,
    lifeStage,
    health: world.playerHealth,
    day: Math.floor(world.worldMinute / 1440) + 1,
    hour: Math.floor((world.worldMinute % 1440) / 60),
    minute: world.worldMinute % 60,
    flags: [...new Set(flags)],
    journal: [...save.journal, ...journal, ...lifeStageJournal].slice(-200),
  };
}

/** Advance persistent world time from the wall clock without coupling the UI to simulation rules. */
export function advanceLivingWorldTick(current: Save, now: number): Save {
  let world: LivingWorldState = current.livingWorld;
  if (world.lastRealTimeMs === 0) {
    const minute = (current.day - 1) * 1440 + current.hour * 60 + current.minute;
    world = {
      ...world,
      lastRealTimeMs: now,
      worldMinute: minute,
      elapsedRemainderMs: 0,
      playerHealth: current.health,
      threats: Object.fromEntries(Object.entries(world.threats).map(([id, threat]) => [id, { ...threat, nextAdvanceMinute: minute + 180 }])),
    };
  }
  if (current.combat && !world.combat?.active) {
    const enemy = current.combat.enemies?.find(item => item.id === current.combat?.targetId && item.health > 0)
      ?? current.combat.enemies?.find(item => item.health > 0);
    world = {
      ...world,
      combat: {
        active: true,
        enemyId: enemy?.id ?? current.combat.enemy,
        enemyName: enemy?.name ?? current.combat.enemy,
        enemyDamage: Math.max(1, Math.floor((enemy?.attack ?? current.combat.enemyAttack) / 2)),
        lastPlayerActionAtMs: world.lastRealTimeMs,
        nextIdleDamageAtMs: world.lastRealTimeMs + 600000,
      },
    };
  } else if (!current.combat && world.combat) {
    world = { ...world, combat: null };
  }
  world = { ...world, playerHealth: current.health };
  const advanced = catchUpLivingWorld(world, now, {}, { flags: current.flags });
  if (JSON.stringify(advanced) === JSON.stringify(current.livingWorld)) return current;
  return applyLivingWorldState(current, advanced, current.livingWorld);
}
