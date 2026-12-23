import { catchUpLivingWorld, type LivingWorldState } from "@/jianghu/living-world";
import type { Save } from "@/jianghu/engine";

export function applyLivingWorldState(save: Save, world: LivingWorldState, previous: LivingWorldState): Save {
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
    health: world.playerHealth,
    day: Math.floor(world.worldMinute / 1440) + 1,
    hour: Math.floor((world.worldMinute % 1440) / 60),
    minute: world.worldMinute % 60,
    flags: [...new Set(flags)],
    journal: [...save.journal, ...journal].slice(-200),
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
