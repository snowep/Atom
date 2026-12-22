import {
  npcCatalog,
  npcsAtLocation,
  places,
  type Item,
  type NpcId,
  type Place,
  type Save,
} from "./engine";

export type DungeonMasterCombatMove =
  | "attack"
  | "technique"
  | "guard"
  | "dodge"
  | "use-healing-pill"
  | "use-qi-pill"
  | "flee"
  | "death-save";

export type DungeonMasterIntent =
  | { type: "look" }
  | { type: "map" }
  | { type: "begin-campaign" }
  | { type: "travel"; place: Place }
  | { type: "talk"; npcId: NpcId; message?: string }
  | { type: "story-choice"; choiceId: string }
  | { type: "gather"; item: Item }
  | { type: "cultivate" | "train" | "rest" }
  | { type: "combat"; move: DungeonMasterCombatMove }
  | { type: "combat-move"; direction: "toward" | "away" };

export type DungeonMasterParseResult =
  | { status: "matched"; intent: DungeonMasterIntent }
  | { status: "ambiguous-npc"; npcIds: NpcId[]; message: string }
  | { status: "unavailable-npc"; npcId: NpcId; message: string }
  | { status: "unmatched"; message: string };

const PLACE_ALIASES: Record<Place, string[]> = {
  village: ["willowbank", "willowbank village", "village"],
  forest: ["bamboo forest", "whispering bamboo", "whispering bamboo forest", "bamboo"],
  valley: ["herb valley", "misty herb valley", "valley"],
  sect: ["azure sect", "azure mountain", "azure mountain sect", "sect"],
  shrine: ["moon shrine", "ruined moon shrine", "shrine"],
  market: ["south market", "south gate market", "market"],
  "river-town": ["river town", "lantern river town", "ferry town"],
  "mountain-pass": ["cloudbreak pass", "mountain pass", "pass"],
  "abandoned-mine": ["iron mine", "hollow iron mine", "abandoned mine", "mine"],
  "hidden-grove": ["stillwater grove", "stillwater hidden grove", "hidden grove", "grove"],
};

const NPC_ALIASES: Record<NpcId, string[]> = {
  herbalist: ["mei qinglan", "mei", "herbalist", "village healer", "healer"],
  grandmother: ["lin yueqin", "grandmother", "lin's grandmother", "lin’s grandmother", "village elder"],
  lin: ["lin zhaoyu", "lin"],
  gatekeeper: ["zhao shouyi", "gatekeeper"],
  "outer-disciple": ["bai cheng’an", "bai cheng'an", "outer disciple"],
  instructor: ["han zhengyuan", "instructor", "outer court instructor"],
  "market-trader": ["guo wenchang", "market trader", "merchant", "trader"],
  "caravan-scout": ["lu rui'an", "lu rui’an", "caravan scout", "scout"],
  "mine-foreman": ["qiao shide", "mine foreman", "foreman"],
  "grove-hermit": ["mo cangshan", "grove hermit", "hermit"],
  "shen-yue": ["shen wenyue", "shen yue", "physician"],
  "mu-qing": ["mu qing", "sword saint", "recluse"],
  "qiao-forgemaster": ["qiao forgemaster", "forgemaster", "smith"],
  "abbess-lian": ["abbess lian", "abbess"],
  "black-veil-envoy": ["black veil envoy", "envoy"],
};

const UNMATCHED_MESSAGE =
  "I cannot resolve that action yet. Try a direct instruction such as “look”, “map”, “travel to the bamboo forest”, “ask Lin Yueqin where Lin went”, “follow the tracks”, “attack”, “guard”, “cultivate”, or “rest”.";

function normalize(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function currentStoryStage(save: Save): string | undefined {
  return save.progress.herbalist;
}

function resolveNpcMention(raw: string, save: Save): { npcId: NpcId; explicit: boolean } | null {
  const query = normalize(raw);
  const present = new Set(npcsAtLocation(save).map((person) => person.id));
  const explicitMatches = (Object.keys(NPC_ALIASES) as NpcId[])
    .filter((id) => NPC_ALIASES[id].some((alias) => query.includes(normalize(alias))));

  if (explicitMatches.length > 0) {
    const presentMatches = explicitMatches.filter((id) => present.has(id));
    if (presentMatches.length === 1) return { npcId: presentMatches[0], explicit: true };
    if (presentMatches.length > 1) return null;
    return { npcId: explicitMatches[0], explicit: true };
  }

  // During the Missing Herbalist opening, questions about Lin's absence are directed to his grandmother.
  if (
    currentStoryStage(save) === "start"
    && save.place === "village"
    && /\b(lin|missing|vanished|disappeared|where|last route|last seen|went|gone)\b/.test(query)
    && present.has("grandmother")
  ) {
    return { npcId: "grandmother", explicit: false };
  }

  const askLike = /^(talk|speak|ask|question|tell|greet)\b/.test(query);
  if (askLike && present.size === 1) {
    return { npcId: [...present][0], explicit: false };
  }
  return null;
}

function parseTravel(raw: string): Place | null {
  const query = normalize(raw);
  const hasTravelVerb = /\b(go|travel|walk|ride|head|return|move|journey|take me)\b/.test(query);
  if (!hasTravelVerb) return null;
  const matches = (Object.keys(PLACE_ALIASES) as Place[])
    .filter((place) => PLACE_ALIASES[place].some((alias) => query.includes(normalize(alias))));
  return matches.length === 1 ? matches[0] : null;
}

function parseStoryChoice(save: Save, query: string): string | null {
  const stage = currentStoryStage(save);
  if (!stage) return null;

  if (stage === "start") {
    if (/\b(search|look for|find|head into|enter the forest|start searching)\b/.test(query)) return "search";
  }

  if (stage === "trail") {
    if (/\b(careful|read the tracks|study the tracks|follow the tracks|track carefully|inspect the trail)\b/.test(query)) return "careful";
    if (/\b(rush|run after|follow quickly|take the freshest prints)\b/.test(query)) return "rush";
  }

  if (stage === "trail-lost") {
    if (/\b(red thread|follow the thread|search for the next knot|find the markers)\b/.test(query)) return "follow-thread";
  }

  if (stage === "shrine") {
    if (/\b(treat|bandage|bind|heal|set his ankle|medicine)\b/.test(query)) return "treat";
    if (/\b(draw (the )?(boar|beast) away|distract|lure|face the beast|confront the beast|rescue lin)\b/.test(query)) return "rescue";
    if (/\b(withdraw|fall back|leave the shrine|seek help)\b/.test(query)) return "retreat";
  }

  if (stage === "ending-treated" || stage === "ending-wounded") {
    if (/\b(fight|face|confront|engage|attack|defeat|challenge)\b/.test(query)) return "engage";
  }

  if (stage === "boss") {
    if (/\b(escort|bring lin home|take lin home|return with lin)\b/.test(query)) return "escort";
    if (/\b(withdraw|fall back|retreat)\b/.test(query)) return "withdraw";
    if (/\b(fight|face|confront|engage|attack|defeat|challenge|strike)\b/.test(query)) return "engage";
  }

  if (stage === "retreated") {
    if (/\b(try again|retry|prepare and return|search again)\b/.test(query)) return "retry";
    if (/\b(give up|leave it|abandon the search)\b/.test(query)) return "close";
  }

  if (stage === "ending-safe") {
    if (/\b(complete|close the story|let lin speak|let him explain|finish the rescue|tell them)\b/.test(query)) return "close";
  }

  return null;
}

export function parseDungeonMasterCommand(save: Save, rawMessage: string): DungeonMasterParseResult {
  const raw = rawMessage.trim();
  const query = normalize(raw);
  if (!query) return { status: "unmatched", message: "Tell me what you do next. You can look around, check the map, speak to someone, or give a direct action." };

  if (/^(look|look around|observe|inspect surroundings|where am i|describe this place|what do i see)$/.test(query)) {
    return { status: "matched", intent: { type: "look" } };
  }
  if (/^(map|show map|open map|where can i go|show routes)$/.test(query)) {
    return { status: "matched", intent: { type: "map" } };
  }
  if (/\b(begin|start|accept)\b.*\b(campaign|main story|missing herbalist|rescue|adventure)\b/.test(query) || query === "begin campaign") {
    return { status: "matched", intent: { type: "begin-campaign" } };
  }

  if (save.combat) {
    if (/\b(death save|roll to live|stabilize myself)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "death-save" } };
    if (/\b(healing pill|healing medicine|heal myself|use medicine)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "use-healing-pill" } };
    if (/\b(qi pill|restore qi)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "use-qi-pill" } };
    if (/\b(technique|martial art|special move|use my art)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "technique" } };
    if (/\b(guard|block|parry|brace|defend)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "guard" } };
    if (/\b(dodge|evade|sidestep)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "dodge" } };
    if (/\b(flee|escape|run away)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "flee" } };
    if (/\b(advance|move closer|close the distance|step forward|move in)\b/.test(query)) return { status: "matched", intent: { type: "combat-move", direction: "toward" } };
    if (/\b(step back|fall back|move away|retreat a step)\b/.test(query)) return { status: "matched", intent: { type: "combat-move", direction: "away" } };
    if (/\b(attack|strike|slash|thrust|hit|swing)\b/.test(query)) return { status: "matched", intent: { type: "combat", move: "attack" } };
  }

  const travelTarget = parseTravel(raw);
  if (travelTarget) {
    if (!places[save.place].links.includes(travelTarget)) {
      return {
        status: "unmatched",
        message: `${places[travelTarget].name} is not directly connected to ${places[save.place].name}. Use the map to follow a connected route.`,
      };
    }
    return { status: "matched", intent: { type: "travel", place: travelTarget } };
  }

  if (
    currentStoryStage(save) === "start"
    && save.place === "village"
    && /\\blin\\b/.test(query)
    && /\\b(where|went|gone|missing|last route|last seen|what happened|disappeared|vanished)\\b/.test(query)
  ) {
    const grandmotherPresent = npcsAtLocation(save).some((person) => person.id === "grandmother");
    if (grandmotherPresent) {
      return { status: "matched", intent: { type: "talk", npcId: "grandmother", message: raw } };
    }
  }

  if (
    currentStoryStage(save) === "start"
    && save.place === "village"
    && /\blin\b/.test(query)
    && /\b(where|went|gone|missing|last route|last seen|what happened|disappeared|vanished)\b/.test(query)
    && npcsAtLocation(save).some((person) => person.id === "grandmother")
  ) {
    return { status: "matched", intent: { type: "talk", npcId: "grandmother", message: raw } };
  }

  if (/\b(talk|speak|ask|question|greet)\b/.test(query)) {
    const target = resolveNpcMention(raw, save);
    if (target) {
      const present = npcsAtLocation(save).some((person) => person.id === target.npcId);
      if (!present) {
        const npcName = npcCatalog[target.npcId].name;
        return { status: "unavailable-npc", npcId: target.npcId, message: `${npcName} is not at ${places[save.place].name} at this time. Check their schedule or travel to their home.` };
      }
      const simpleConversation = /^(talk|speak|greet)( to)?\b/.test(query) && query.replace(/\b(to|talk|speak|greet)\b/g, "").trim().length < 24;
      return {
        status: "matched",
        intent: { type: "talk", npcId: target.npcId, ...(simpleConversation ? {} : { message: raw }) },
      };
    }
    const present = npcsAtLocation(save);
    if (present.length > 1) {
      return {
        status: "ambiguous-npc",
        npcIds: present.map((person) => person.id),
        message: "Several people are here. Name the person you want to speak with.",
      };
    }
  }

  const storyChoice = parseStoryChoice(save, query);
  if (storyChoice) return { status: "matched", intent: { type: "story-choice", choiceId: storyChoice } };

  if (/\b(gather|forage|pick|collect)\b/.test(query)) {
    const item: Item = /\b(spirit grass|spiritgrass)\b/.test(query) ? "spiritGrass"
      : /\b(ore|iron)\b/.test(query) ? "ore"
      : /\b(wood|timber)\b/.test(query) ? "wood"
      : "herb";
    return { status: "matched", intent: { type: "gather", item } };
  }
  if (/\b(cultivate|meditate|circulate qi|practice breathing)\b/.test(query)) return { status: "matched", intent: { type: "cultivate" } };
  if (/\b(train|practice forms|practise forms|martial practice)\b/.test(query)) return { status: "matched", intent: { type: "train" } };
  if (/\b(rest|sleep|make camp|recover)\b/.test(query)) return { status: "matched", intent: { type: "rest" } };

  return { status: "unmatched", message: UNMATCHED_MESSAGE };
}
