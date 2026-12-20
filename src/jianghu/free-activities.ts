import { advanceWorldTime, npcCatalog, places, type Item, type NpcId, type Place, type Save, type SkillId } from "./engine";

export type FreeActivity =
  | { type: "read"; subject?: "manual" | "poem" | "travelogue" | "inscription" }
  | { type: "observe" }
  | { type: "pick-up" }
  | { type: "play-animal" }
  | { type: "hunt" }
  | { type: "fish" }
  | { type: "practice"; skill?: SkillId }
  | { type: "meditate" }
  | { type: "camp" }
  | { type: "follow-npc"; npc: NpcId };

export type FreeActivityResult = { save: Save; ok: boolean; message: string; outcome: string; timeSpentMinutes: number };

type Wildlife = { id: string; name: string; places: Place[]; temperament: "shy" | "calm" | "dangerous"; difficulty: number; playText: string; huntText: string };
export const looseObjectCatalog: Record<Place, Array<Item | "coins">> = {
  village: ["wood", "coins"],
  forest: ["herb", "wood", "spiritGrass"],
  valley: ["herb", "spiritGrass"],
  sect: ["wood", "ore", "coins"],
  shrine: ["spiritGrass", "ore"],
  market: ["ore", "coins"],
  "river-town": ["wood", "herb", "coins"],
  "mountain-pass": ["ore", "wood"],
  "abandoned-mine": ["ore", "spiritGrass"],
  "hidden-grove": ["herb", "spiritGrass", "wood"]
};

export const wildlifeCatalog: Wildlife[] = [
  { id: "village-dog", name: "village dog", places: ["village", "market", "river-town"], temperament: "calm", difficulty: 1, playText: "The dog circles once, then settles beside you.", huntText: "There is no reason to hunt a village dog." },
  { id: "bamboo-hare", name: "bamboo hare", places: ["forest", "valley"], temperament: "shy", difficulty: 2, playText: "The hare watches from the grass before vanishing into the undergrowth.", huntText: "You follow the hare's tracks through the bamboo." },
  { id: "white-fox", name: "white fox", places: ["forest", "hidden-grove", "shrine"], temperament: "shy", difficulty: 5, playText: "The white fox studies you from the edge of the path. It does not flee, but it does not approach.", huntText: "The white fox slips through a narrow gap before you can close the distance." },
  { id: "mountain-boar", name: "mountain boar", places: ["forest", "valley", "mountain-pass"], temperament: "dangerous", difficulty: 4, playText: "The boar snorts and stamps. It is not safe to approach.", huntText: "You track the boar by broken brush and churned earth." },
  { id: "river-crane", name: "river crane", places: ["river-town", "hidden-grove"], temperament: "shy", difficulty: 3, playText: "The crane steps away through the shallows, leaving a feather caught in the reeds.", huntText: "The crane takes flight before you can get close." },
  { id: "mountain-goat", name: "mountain goat", places: ["mountain-pass", "abandoned-mine"], temperament: "calm", difficulty: 3, playText: "The goat returns to grazing after deciding you are not a threat.", huntText: "You follow the goat's trail along the rocky ledge." }
];

const readingSubjects = {
  manual: "You study a passage on stance, breath and the reason a technique begins before the blade moves.",
  poem: "You read an old poem about a ferryman who crossed the river only when the moon disappeared.",
  travelogue: "A traveller's notes describe roads, weather signs and the habits of people beyond this region.",
  inscription: "You copy a fragment of an old inscription and compare its rhythm with your own breathing."
} as const;

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
function hash(input: string): number {
  let value = 2166136261;
  for (let i = 0; i < input.length; i++) value = Math.imul(value ^ input.charCodeAt(i), 16777619);
  return value >>> 0;
}
function roll(save: Save, key: string): number { return hash(`${save.seed}:${save.day}:${save.hour}:${save.minute}:${save.place}:${key}`) % 20 + 1; }
function addProgress(save: Save, key: string, amount = 1): void {
  const current = Number(save.progress[key] ?? 0);
  save.progress[key] = String((Number.isFinite(current) ? current : 0) + amount);
}
function addFlag(save: Save, flag: string): void { if (!save.flags.includes(flag)) save.flags.push(flag); }
function dailyStock(save: Save, key: string, initial: number): number {
  const progressKey = `daily-stock:${key}:${save.day}`;
  const remaining = save.progress[progressKey] === undefined ? initial : Number(save.progress[progressKey]);
  return Number.isFinite(remaining) ? Math.max(0, remaining) : 0;
}
function consumeDailyStock(save: Save, key: string, initial: number): void {
  const progressKey = `daily-stock:${key}:${save.day}`;
  save.progress[progressKey] = String(Math.max(0, dailyStock(save, key, initial) - 1));
}
function awardDiminishingSkillXp(save: Save, skill: SkillId, amount: number, key: string): void {
  const progressKey = `daily-practice:${key}:${save.day}`;
  const uses = Number(save.progress[progressKey] ?? 0);
  const multiplier = uses < 3 ? 1 : uses < 5 ? 0.25 : 0;
  save.progress[progressKey] = String(uses + 1);
  if (multiplier > 0) addSkillXp(save, skill, Math.max(1, Math.floor(amount * multiplier)));
}
function addSkillXp(save: Save, skill: SkillId, amount: number): void {
  const progress = save.skills[skill];
  if (!progress) return;
  progress.xp += amount;
  while (progress.level < 10 && progress.xp >= 100 + progress.level * 50) {
    progress.xp -= 100 + progress.level * 50;
    progress.level++;
  }
  if (progress.level >= 10) progress.xp = 0;
}
function record(save: Save, title: string, text: string): void {
  const eventId = `free-${save.day}-${save.hour}-${save.minute}-${save.worldEvents.length}-${hash(title + text)}`;
  save.journal = [...save.journal, { id: eventId, day: save.day, title, text }].slice(-200);
  save.worldEvents = [...save.worldEvents, { id: eventId, day: save.day, hour: save.hour, minute: save.minute, place: save.place, title, text }].slice(-200);
}

function fail(save: Save, message: string): FreeActivityResult { return { save, ok: false, message, outcome: message, timeSpentMinutes: 0 }; }

export function resolveFreeActivity(original: Save, activity: FreeActivity): FreeActivityResult {
  if (original.combat) return fail(original, "You cannot take a quiet activity while combat is underway.");
  const save = structuredClone(original);
  const key = JSON.stringify(activity);
  const d20 = roll(save, key);
  let minutes = 30;
  let message = "";
  let title = "Free activity";
  const currentPlace = places[save.place];

  switch (activity.type) {
    case "read": {
      minutes = 45;
      const subject = activity.subject ?? "travelogue";
      if (subject === "inscription" && save.place !== "shrine" && save.place !== "hidden-grove") return fail(original, "There is no inscription here to study.");
      const flag = `free-reading:${save.place}:${subject}`;
      const firstStudyToday = !save.flags.includes(`${flag}:${save.day}`);
      addFlag(save, flag);
      addFlag(save, `${flag}:${save.day}`);
      addProgress(save, `reading:${subject}`);
      if (firstStudyToday) awardDiminishingSkillXp(save, subject === "manual" || subject === "inscription" ? "cultivation" : "perception", 12, `reading:${save.place}:${subject}`);
      message = readingSubjects[subject];
      title = "Read by the roadside";
      break;
    }
    case "observe": {
      minutes = 20;
      const flag = `observed:${save.place}:${save.day}`;
      const firstObservationToday = !save.flags.includes(flag);
      addFlag(save, flag);
      if (firstObservationToday) awardDiminishingSkillXp(save, "perception", 10, `observe:${save.place}`);
      message = d20 + save.perception >= 18
        ? `You notice a detail others overlook around ${currentPlace.name}. A useful clue is recorded.`
        : `You take in the people and surroundings at ${currentPlace.name}. Nothing demands your attention, but you learn the rhythm of the place.`;
      if (d20 + save.perception >= 18) addFlag(save, `observation-clue:${save.place}`);
      title = "Observe the surroundings";
      break;
    }
    case "pick-up": {
      const available = looseObjectCatalog[save.place];
      minutes = 5;
      if (dailyStock(save, `scavenge:${save.place}`, 3) <= 0) return fail(original, "You have already searched the loose objects here. The area needs time to replenish.");
      consumeDailyStock(save, `scavenge:${save.place}`, 3);
      const object = available[d20 % available.length];
      const quantity = d20 >= 17 ? 2 : 1;
      if (object === "coins") save.coins += quantity;
      else save.inventory[object] = Math.max(0, save.inventory[object] ?? 0) + quantity;
      addProgress(save, `found-object:${save.place}`);
      message = object === "coins" ? `You find ${quantity} loose coin${quantity > 1 ? "s" : ""} near the path.` : quantity > 1 ? `You notice and collect ${quantity} pieces of ${object}.` : `You pick up a usable piece of ${object} from the ground.`;
      title = "Pick up an overlooked object";
      break;
    }
    case "play-animal": {
      const animal = wildlifeCatalog.find((entry) => entry.places.includes(save.place) && entry.temperament !== "dangerous");
      if (!animal) return fail(original, "No approachable animal is nearby.");
      minutes = 15;
      const relationKey = `animal:${animal.id}`;
      const current = save.relations[relationKey] ?? 0;
      const dailyBondKey = `animal-bond:${animal.id}:${save.day}`;
      const firstBondToday = !save.flags.includes(dailyBondKey);
      const gain = firstBondToday ? (d20 >= animal.difficulty + 10 ? 3 : 1) : 0;
      addFlag(save, dailyBondKey);
      save.relations[relationKey] = clamp(current + gain, 0, 100);
      if (save.relations[relationKey] >= 10) addFlag(save, `animal-familiar:${animal.id}`);
      message = animal.playText;
      title = `Spend time with a ${animal.name}`;
      break;
    }
    case "hunt": {
      const animal = wildlifeCatalog.find((entry) => entry.places.includes(save.place) && entry.temperament !== "calm");
      if (!animal) return fail(original, "There is no suitable game in this area.");
      if (save.stamina < 8) return fail(original, "You are too exhausted to hunt safely.");
      if (dailyStock(save, `hunt:${save.place}:${animal.id}`, 2) <= 0) return fail(original, "The nearby game has scattered. Try another area or return another day.");
      consumeDailyStock(save, `hunt:${save.place}:${animal.id}`, 2);
      minutes = 60;
      save.stamina = Math.max(0, save.stamina - 8);
      const success = d20 + save.perception + Math.floor(save.agility / 2) >= 14 + animal.difficulty;
      addProgress(save, `hunting-attempts:${animal.id}`);
      if (success) {
        const trophy = animal.id === "mountain-boar" ? "boar" : animal.id === "river-crane" ? "feather" : "small-game";
        addProgress(save, `hunting-trophy:${trophy}`);
        save.coins += 2 + (d20 % 4);
        message = `${animal.huntText} You return with usable game and record the harvest.`;
      } else {
        message = `${animal.huntText} The trail goes cold; you return with no catch.`;
      }
      awardDiminishingSkillXp(save, "perception", success ? 18 : 8, `hunt:${save.place}`);
      title = "Hunt beyond the road";
      break;
    }
    case "fish": {
      if (save.place !== "river-town" && save.place !== "hidden-grove") return fail(original, "There is no safe fishing access here.");
      minutes = 45;
      if (dailyStock(save, `fish:${save.place}`, 3) <= 0) return fail(original, "The fish have gone quiet at this spot. Return after the waters replenish.");
      consumeDailyStock(save, `fish:${save.place}`, 3);
      addProgress(save, "fishing-attempts");
      const success = d20 + save.perception >= 12;
      if (success) { addProgress(save, "fish-caught"); save.coins += 2; message = "You catch a small river fish and keep it for camp."; }
      else message = "The water moves beneath your line. You catch nothing this time.";
      awardDiminishingSkillXp(save, "perception", 8, `fish:${save.place}`);
      title = "Fish by the water";
      break;
    }
    case "practice": {
      minutes = 30;
      if (save.stamina < 5) return fail(original, "You need more stamina before practising.");
      save.stamina -= 5;
      const skill = activity.skill ?? "swordsmanship";
      awardDiminishingSkillXp(save, skill, 15, `practice:${skill}`);
      addProgress(save, `practice:${skill}`);
      message = `You repeat the fundamentals of ${skill} until your breathing steadies.`;
      title = "Practise without a quest";
      break;
    }
    case "meditate": {
      minutes = 60;
      const recovered = Math.min(12, Math.max(0, 100 - save.qi));
      save.qi += recovered;
      awardDiminishingSkillXp(save, "cultivation", 15, "meditation");
      addProgress(save, "meditation-sessions");
      message = recovered > 0 ? `You settle your breath and recover ${recovered} Qi.` : "Your Qi is already settled. You gain a little comprehension from stillness.";
      title = "Meditate in seclusion";
      break;
    }
    case "camp": {
      minutes = 240;
      save.health = Math.min(100, save.health + 20);
      save.stamina = Math.min(100, save.stamina + 35);
      save.qi = Math.min(100, save.qi + 10);
      addProgress(save, "camping-nights");
      message = "You make a modest camp, tend your belongings and rest. The Jianghu continues beyond the firelight.";
      title = "Make camp";
      break;
    }
    case "follow-npc": {
      const npc = npcCatalog[activity.npc];
      const phase = save.hour >= 5 && save.hour < 11 ? "morning" : save.hour >= 11 && save.hour < 17 ? "afternoon" : save.hour >= 17 && save.hour < 21 ? "evening" : "night";
      const schedule = npc.afterFlag && save.flags.includes(npc.afterFlag.flag) ? npc.afterFlag.schedule : npc.schedule;
      const destination = schedule[phase];
      if (destination !== save.place) return fail(original, `${npc.name} is not here at this time.`);
      minutes = 20;
      addFlag(save, `observed-routine:${activity.npc}`);
      addProgress(save, `followed-npc:${activity.npc}`);
      message = `You keep a discreet distance from ${npc.name} and learn something about their routine.`;
      title = `Follow ${npc.name}`;
      break;
    }
  }

  advanceWorldTime(save, minutes);
  save.seed = hash(`${save.seed}:${key}:${save.day}:${save.hour}:${save.minute}`);
  record(save, title, message);
  return { save, ok: true, message, outcome: message, timeSpentMinutes: minutes };
}
