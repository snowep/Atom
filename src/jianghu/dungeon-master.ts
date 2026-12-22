import {
  npcIdentityKnown,
  npcCatalog,
  npcsAtLocation,
  originCatalog,
  places,
  stories,
  worldPhase,
  type NpcId,
  type Place,
  type Save,
} from "./engine";
import { PLAYER_CLASSES } from "./player-content";
import { npcNarrativeRegistry } from "./narrative-registry";

const hiddenNpcNames = new Set<NpcId>(["caravan-scout", "grove-hermit", "mu-qing", "black-veil-envoy"]);
const hiddenNpcOccupations = new Set<NpcId>(["shen-yue", "abbess-lian", "black-veil-envoy"]);

export type DungeonMasterNpc = {
  id: NpcId;
  name: string;
  occupation: string;
  faction: string;
  affinity: number;
  trust: number;
  mood: number;
  knownName: boolean;
  knownOccupation: boolean;
};

export type DungeonMasterObjectiveStep = {
  id: string;
  label: string;
  complete: boolean;
  current: boolean;
};

export type DungeonMasterMemory = {
  id: string;
  day: number;
  title: string;
  text: string;
};

export type DungeonMasterScene = {
  location: Place;
  locationName: string;
  region: string;
  timeLabel: string;
  campaignTitle: string;
  campaignTag: string;
  campaignStarted: boolean;
  campaignCompleted: boolean;
  sceneTitle: string;
  sceneText: string;
  objectiveTitle: string;
  objectiveDescription: string;
  objectiveSteps: DungeonMasterObjectiveStep[];
  objectiveProgress: number;
  visibleNpcs: DungeonMasterNpc[];
  connectedPlaces: Array<{ id: Place; name: string; region: string; description: string }>;
  memories: DungeonMasterMemory[];
  combatNarrative: string | null;
};

function formatTime(save: Save): string {
  const phase = worldPhase(save.hour);
  const label = phase[0].toUpperCase() + phase.slice(1);
  return `Day ${save.day} · ${String(save.hour).padStart(2, "0")}:${String(save.minute).padStart(2, "0")} · ${label}`;
}

function currentHerbalistNode(save: Save) {
  const story = stories.find((item) => item.id === "herbalist");
  const nodeId = save.progress.herbalist;
  return story?.nodes.find((node) => node.id === nodeId) ?? null;
}

function createOpeningNarrative(save: Save): string {
  const origin = originCatalog[save.origin]?.name ?? "Wandering Disciple";
  const playerClass = PLAYER_CLASSES.find((item) => item.id === save.classId)?.name ?? "Martial Wanderer";
  const scene = places[save.place];
  return [
    `You are ${save.name}, a ${origin.toLowerCase()} walking the Jianghu as a ${playerClass}. Your path is ${save.martialPath.replaceAll("-", " ")}. Your body has been tempered by training; your meridians hold a small reserve of Qi, and your sword is practical rather than famous.`,
    `After several days on the road, you arrive at ${scene.name}. The settlement lies in the lower reaches of the Jianghu, where ferry crews, travelling merchants and martial wanderers share the same narrow streets. The morning air carries river mist, woodsmoke and the smell of boiled herbs.`,
    "You have no sworn sect, no powerful patron and no deed that the martial world remembers. For now, you are another name passing through Willowbank. What happens next is not yet written.",
  ].join("\n\n");
}

function campaignNarrative(save: Save): { title: string; text: string } {
  const node = currentHerbalistNode(save);
  if (!save.progress.herbalist && !save.completed.includes("herbalist")) {
    return {
      title: "A Quiet Village, An Empty Stall",
      text: createOpeningNarrative(save) + "\n\nNear the village well, Mei Qinglan’s herb baskets sit untouched. Her apprentice, Lin Zhaoyu, has not returned from the bamboo forest. Lin Yueqin, his grandmother, watches the road with a worry she is trying not to show.",
    };
  }
  if (save.progress.herbalist === "loss" || (save.livingWorld.npcStatus.lin === "dead" && !save.flags.includes("lin-rescued"))) {
    return { title: "The Red Thread Cut Short", text: "Lin Zhaoyu died before the rescue could be completed. His death is permanent in this world; the Iron-Tusk Boar King remains alive unless the Chronicle records otherwise. Return to Willowbank and tell Mei Qinglan and Lin Yueqin what happened." };
  }
  if (save.completed.includes("herbalist")) {
    return {
      title: "The Jianghu Remembers",
      text: "Lin Zhaoyu is home. The Iron-Tusk Boar King no longer guards the shrine, and Willowbank has one less reason to fear the lower bamboo path. The village remembers how you handled the danger; Lin remembers that you returned for him.",
    };
  }
  if (save.progress.herbalist === "ending-safe") {
    return {
      title: "The Road Back to Willowbank",
      text: save.flags.includes("boar-king-defeated")
        ? "The Iron-Tusk Boar King lies still beneath the ruined shrine eaves. Lin is safe enough to walk with support. Escort him back to Willowbank."
        : "The Boar King remains alive in its feeding territory, but the drainage passage gave Lin a way out. Escort him back to Willowbank before his ankle worsens.",
    };
  }
  if (save.combat?.enemy === "Iron-Tusk Boar King") {
    return {
      title: "The Iron-Tusk Boar King",
      text: "The beast’s shoulder muscles bunch beneath its coarse hide. One tusk is dark as old iron. It paws at the earth, then lowers its head. Lin is behind the broken pillars. The creature is watching your stance, searching for the instant your weight shifts.",
    };
  }
  if (node) {
    let text = node.text;
    if (node.id === "boss") {
      text += "\n\nThe Iron-Tusk Boar King blocks the only safe way out. Lin is sheltering behind the shrine pillars. You must draw the beast away or defeat it before you can escort him home.";
    }
    if (node.requiredPlace && node.requiredPlace !== save.place) {
      text += `\n\nThe next part of the search is at ${places[node.requiredPlace].name}. You are currently in ${places[save.place].name}; use the connected route on the map to reach it.`;
    }
    return { title: node.title, text };
  }
  return { title: "Willowbank Village", text: createOpeningNarrative(save) };
}

function campaignSteps(save: Save): DungeonMasterObjectiveStep[] {
  const started = Boolean(save.progress.herbalist) || save.completed.includes("herbalist");
  const heardRoute = save.progress.herbalist !== "start" || save.flags.includes("heard-grandmother") || save.flags.includes("heard-woodcutter") || save.flags.includes("searched-without-rumour") || save.flags.includes("found-pouch") || save.flags.includes("found-red-thread") || save.flags.includes("boar-king-defeated") || save.completed.includes("herbalist");
  const foundLin = ["shrine", "ending-treated", "ending-wounded", "boss", "ending-safe"].includes(save.progress.herbalist ?? "") || save.flags.includes("boar-held-shrine") || save.flags.includes("boar-king-alert") || save.flags.includes("lin-rescued");
  const bossDefeated = save.flags.includes("boar-king-defeated");
  const home = save.completed.includes("herbalist");
  const raw = [
    { id: "route", label: "Learn Lin’s last known route", complete: heardRoute },
    { id: "trail", label: "Follow the trail to the ruined shrine", complete: foundLin },
    { id: "boss", label: "Create a safe route out", complete: bossDefeated || save.flags.includes("boar-evaded") },
    { id: "home", label: "Resolve Lin's fate in Willowbank", complete: home || save.flags.includes("lin-death-reported") },
  ];
  const firstIncomplete = raw.findIndex((step) => !step.complete);
  return raw.map((step, index) => ({
    ...step,
    current: started && !home && index === (firstIncomplete < 0 ? raw.length - 1 : firstIncomplete),
  }));
}

export function buildDungeonMasterScene(save: Save): DungeonMasterScene {
  const place = places[save.place];
  const current = campaignNarrative(save);
  const started = Boolean(save.progress.herbalist) || save.completed.includes("herbalist");
  const completed = save.completed.includes("herbalist");
  const visibleNpcs = npcsAtLocation(save).map((person) => ({
    id: person.id,
    name: hiddenNpcNames.has(person.id) && !npcIdentityKnown(save, person.id, "name") ? "Unknown traveler" : person.name,
    occupation: hiddenNpcOccupations.has(person.id) && !npcIdentityKnown(save, person.id, "occupation") ? "Occupation unknown" : person.role,
    faction: person.faction,
    affinity: person.state.affinity,
    trust: person.state.trust,
    mood: person.state.mood,
    knownName: !hiddenNpcNames.has(person.id) || npcIdentityKnown(save, person.id, "name"),
    knownOccupation: !hiddenNpcOccupations.has(person.id) || npcIdentityKnown(save, person.id, "occupation"),
  }));
  const memories = save.journal.slice(-4).reverse().map((entry) => ({
    id: entry.id,
    day: entry.day,
    title: entry.title,
    text: entry.text,
  }));
  const objectiveSteps = campaignSteps(save);
  const objectiveProgress = objectiveSteps.filter((step) => step.complete).length;

  let combatNarrative: string | null = null;
  if (save.combat) {
    const enemy = save.combat.enemy;
    if (enemy === "Iron-Tusk Boar King") {
      const telegraph = save.combat.round > 1 && save.combat.round % 2 === 0
        ? "Its shoulder drops and the scarred tusk turns toward your centre line. The next charge is coming."
        : "It circles the shrine stones, keeping its bulk between you and the open path.";
      combatNarrative = `${enemy} · Round ${save.combat.round}. Intent · Iron-Tusk Charge. ${telegraph} The beast has ${save.combat.enemyHealth} of ${save.combat.enemyMaxHealth} vitality remaining.`;
    } else {
      combatNarrative = `${enemy} · Round ${save.combat.round}. It has ${save.combat.enemyHealth} of ${save.combat.enemyMaxHealth} vitality remaining.`;
    }
  }

  return {
    location: save.place,
    locationName: place.name,
    region: place.region,
    timeLabel: formatTime(save),
    campaignTitle: "The Missing Herbalist",
    campaignTag: "A personal rescue · A living regional threat · Persistent consequences",
    campaignStarted: started,
    campaignCompleted: completed,
    sceneTitle: current.title,
    sceneText: current.text,
    objectiveTitle: "Rescue Lin Zhaoyu and bring him home",
    objectiveDescription: completed
      ? "Lin is home. The village has heard what happened at the shrine."
      : "Find the missing apprentice, overcome the danger at the ruined shrine, and return with him alive.",
    objectiveSteps,
    objectiveProgress,
    visibleNpcs,
    connectedPlaces: place.links.map((id) => ({
      id,
      name: places[id].name,
      region: places[id].region,
      description: places[id].description,
    })),
    memories,
    combatNarrative,
  };
}

export function getDungeonMasterNpcIdentity(id: NpcId): { name: string; occupation: string } {
  const profile = npcNarrativeRegistry[id];
  return {
    name: profile.canonicalName,
    occupation: npcCatalog[id].role,
  };
}
