import type { Save } from "@/jianghu/engine";
import { GAME_TIME_SCALE } from "@/jianghu/character-lifecycle";
import {
  catchUpLivingWorld,
  defeatLivingThreat,
  engageLivingThreat,
  recordLivingPlayerAction,
  releaseLivingThreat,
  returnMissingNpc,
} from "@/jianghu/living-world";
import { applyLivingWorldState } from "@/jianghu/world-tick";

/**
 * Applies the persistent-world consequences of an accepted player action.
 * UI notifications, audio, duplicate-submit protection and React state remain
 * in the component; simulation and save transformation stay in the game domain.
 */
export function applyWorldAction(previousSave: Save, nextSave: Save, now: number): Save {
  let world = catchUpLivingWorld(previousSave.livingWorld, now, {}, { flags: nextSave.flags });
  const idleDamage = Math.max(0, previousSave.health - world.playerHealth);
  world.playerHealth = Math.max(0, nextSave.health - idleDamage);
  const targetMinute = (nextSave.day - 1) * 1440 + nextSave.hour * 60 + nextSave.minute;
  const missingMinutes = Math.max(0, targetMinute - world.worldMinute);

  if (missingMinutes > 0) {
    const simulated = { ...world, lastRealTimeMs: now, combat: null };
    const syntheticMs = Math.ceil(missingMinutes * 60000 / GAME_TIME_SCALE);
    world = catchUpLivingWorld(simulated, now + syntheticMs, {}, { flags: nextSave.flags });
    world.lastRealTimeMs = now;
  }

  const previousBossCombat = previousSave.combat?.enemy === "Iron-Tusk Boar King";
  const bossActor = world.actors["iron-tusk-boar-king"];
  if (nextSave.combat?.enemy === "Iron-Tusk Boar King" && bossActor?.status === "alive") {
    bossActor.health = Math.min(bossActor.health, nextSave.combat.enemyHealth);
    world = engageLivingThreat(world, "iron-tusk-boar-king");
  }

  if (previousBossCombat && !nextSave.combat) {
    if (nextSave.flags.includes("boar-king-defeated")) {
      world = defeatLivingThreat(world, "iron-tusk-boar-king", now);
    } else {
      if (bossActor?.status === "alive") bossActor.health = Math.min(bossActor.health, previousSave.combat!.enemyHealth);
      world = releaseLivingThreat(world, "iron-tusk-boar-king");
    }
  }

  if (!previousSave.flags.includes("mei-returned") && nextSave.flags.includes("mei-returned")) {
    world = returnMissingNpc(world, "herbalist", "Mei Qinglan", "disciple-training", "mentor-returned", now);
  }

  if (nextSave.combat) {
    const enemy = nextSave.combat.enemies?.find((item) => item.id === nextSave.combat?.targetId && item.health > 0)
      ?? nextSave.combat.enemies?.find((item) => item.health > 0);
    if (!world.combat?.active) {
      world = {
        ...world,
        combat: {
          active: true,
          enemyId: enemy?.id ?? nextSave.combat.enemy,
          enemyName: enemy?.name ?? nextSave.combat.enemy,
          enemyDamage: Math.max(1, Math.floor((enemy?.attack ?? nextSave.combat.enemyAttack) / 2)),
          lastPlayerActionAtMs: now,
          nextIdleDamageAtMs: now + 600000,
        },
      };
    }
    world = recordLivingPlayerAction(world, now);
  } else {
    world = { ...world, combat: null };
  }

  world.playerDead = world.playerHealth <= 0 && !!nextSave.combat;
  return applyLivingWorldState(nextSave, world, previousSave.livingWorld);
}
