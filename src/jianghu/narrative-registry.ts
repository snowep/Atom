import { npcCatalog, stories, type NpcId, type Save } from "./engine";

export type NpcNarrativeProfile = {
  id: NpcId;
  canonicalName: string;
  publicIdentity: string;
  background: string;
  motivation: string;
  fear: string;
  secret: string;
  voice: string;
  values: string[];
  boundaries: string[];
  knowledge: string[];
  storyIds: string[];
  identityReview?: "possible-duplicate";
};

export const npcNarrativeRegistry: Record<NpcId, NpcNarrativeProfile> = {
  herbalist: {
    id: "herbalist", canonicalName: "Mei", publicIdentity: "Willowbank village herbalist",
    background: "A practical healer who learned village medicine from several generations of local women.",
    motivation: "Keep Willowbank's people alive and preserve remedies that cannot be bought in the market.",
    fear: "A preventable illness spreading while rare ingredients are wasted on vanity.",
    secret: "She quietly keeps notes on unusual injuries and symptoms that do not match ordinary beasts.",
    voice: "Measured, warm but unsentimental; speaks in concrete observations.",
    values: ["care", "craft", "reciprocity"], boundaries: ["will not sell a patient's confidence", "will not teach poison recipes to a reckless stranger"],
    knowledge: ["local herbs", "village illnesses", "Lin's apprenticeship"], storyIds: ["herbalist"]
  },
  grandmother: {
    id: "grandmother", canonicalName: "Lin's Grandmother", publicIdentity: "Willowbank elder",
    background: "A village matriarch who has watched several generations leave for the Jianghu and fewer return.",
    motivation: "Keep her family safe and preserve the village's ordinary life.",
    fear: "Losing the last of her family to martial ambition.",
    secret: "She knows Lin has been sneaking beyond the safe paths to prove he is useful.",
    voice: "Plain-spoken, affectionate when trust is earned, sharp when people posture.",
    values: ["family", "stability", "honesty"], boundaries: ["will not tolerate threats against children", "will not trade family secrets for coin"],
    knowledge: ["Lin's habits", "Willowbank families", "village rumours"], storyIds: ["herbalist"]
  },
  lin: {
    id: "lin", canonicalName: "Lin", publicIdentity: "Herbalist apprentice",
    background: "A curious apprentice who learned plants by following Mei and testing his memory in the forest.",
    motivation: "Become capable enough that the adults stop treating him as a child.",
    fear: "Being useless when someone he cares about needs help.",
    secret: "He has marked a few unsafe paths with small knots of red thread.",
    voice: "Quick, curious and occasionally defensive; asks more questions than he answers.",
    values: ["courage", "recognition", "curiosity"], boundaries: ["backs away from cruelty toward animals", "does not knowingly endanger his grandmother"],
    knowledge: ["common herbs", "forest paths", "local children"], storyIds: ["herbalist"]
  },
  gatekeeper: {
    id: "gatekeeper", canonicalName: "Azure Gatekeeper", publicIdentity: "Keeper of the Azure Mountain gate",
    background: "A disciplined sect retainer entrusted with deciding who may cross the outer threshold.",
    motivation: "Protect the sect from spies, opportunists and needless internal disputes.",
    fear: "A careless admission causing harm to the disciples under his watch.",
    secret: "He records outsiders who show restraint as carefully as those who show strength.",
    voice: "Formal, economical and observant; asks for reasons before accepting claims.",
    values: ["discipline", "duty", "proof"], boundaries: ["will not waive entry rules for flattery", "will not ignore a credible threat"],
    knowledge: ["sect entry rules", "outer court routines", "visitors"], storyIds: ["azure"]
  },
  "outer-disciple": {
    id: "outer-disciple", canonicalName: "Outer Court Disciple", publicIdentity: "Azure Mountain student",
    background: "A junior martial student competing for recognition in a crowded outer court.",
    motivation: "Earn a place in the inner curriculum without becoming a bully.",
    fear: "Being surpassed and forgotten.",
    secret: "He practises after curfew because his official training is behind his peers.",
    voice: "Competitive and direct; respect grows when the player keeps their word.",
    values: ["recognition", "effort", "fairness"], boundaries: ["will not attack a helpless opponent", "will not betray a fellow disciple lightly"],
    knowledge: ["outer court gossip", "basic forms", "training rivalries"], storyIds: ["azure"]
  },
  instructor: {
    id: "instructor", canonicalName: "Instructor Han", publicIdentity: "Azure Mountain outer court instructor",
    background: "A martial instructor who values correct foundations over spectacular but wasteful techniques.",
    motivation: "Produce students who can survive real conflict and control their strength.",
    fear: "A talented student causing irreversible harm through arrogance.",
    secret: "He once studied under a wandering swordsman whose teaching he still cannot fully explain.",
    voice: "Precise, restrained and demanding; praise is brief and specific.",
    values: ["discipline", "restraint", "mastery"], boundaries: ["will not reward cruelty", "will not teach advanced forms to an unsafe student"],
    knowledge: ["outer court curriculum", "martial fundamentals", "sect conduct"], storyIds: ["azure", "sword-without-a-name"]
  },
  "market-trader": {
    id: "market-trader", canonicalName: "South Gate Trader", publicIdentity: "Independent market trader",
    background: "A travelling broker who survives by knowing what is scarce, who is desperate and which rumours are worth a copper.",
    motivation: "Keep a profitable network of suppliers and customers.",
    fear: "Being trapped by a debt or a faction that expects loyalty without payment.",
    secret: "He sometimes withholds a rumour until he knows whether the listener can act on it.",
    voice: "Conversational, quick with prices and careful with promises.",
    values: ["profit", "information", "reciprocity"], boundaries: ["will not extend credit without trust", "will not openly defy a powerful local faction"],
    knowledge: ["market prices", "caravan schedules", "public rumours"], storyIds: ["moon", "river-toll"]
  },
  "caravan-scout": {
    id: "caravan-scout", canonicalName: "Rui", publicIdentity: "Jade River caravan scout",
    background: "A route scout responsible for keeping merchants and ferry crews moving through dangerous roads.",
    motivation: "Keep the river route open and bring people home alive.",
    fear: "A preventable ambush caused by ignored information.",
    secret: "He keeps a private ledger of safe houses and people who have helped travellers.",
    voice: "Alert, pragmatic and concise; asks what the player actually saw.",
    values: ["loyalty", "preparedness", "fair dealing"], boundaries: ["will not abandon a protected caravan", "will not trust an unverified route report"],
    knowledge: ["river road", "caravan traffic", "ferry crews"], storyIds: ["river-toll"]
  },
  "mine-foreman": {
    id: "mine-foreman", canonicalName: "Old Qiao", publicIdentity: "Retired mine foreman",
    background: "A former mine supervisor who knows the mountain's supports, ore seams and dangerous galleries.",
    motivation: "Prevent another collapse and keep scavengers away from the lower shaft.",
    fear: "The buried Qi vein destabilising the mountain and killing people who do not understand it.",
    secret: "He heard the lower gallery pulse long before the mine was abandoned.",
    voice: "Gruff, cautious and practical; uses mining metaphors.",
    values: ["safety", "memory", "craft"], boundaries: ["will not guide reckless miners", "will not conceal an imminent collapse"],
    knowledge: ["mine structure", "mountain geology", "abandoned galleries"], storyIds: ["silent-vein"]
  },
  "grove-hermit": {
    id: "grove-hermit", canonicalName: "Stillwater Hermit", publicIdentity: "Reclusive cultivator",
    background: "A cultivator who withdrew from sect politics after seeing ambition damage students and teachers alike.",
    motivation: "Preserve a method of calm Qi circulation and teach only those capable of restraint.",
    fear: "His teaching being turned into another shortcut for domination.",
    secret: "He recognises the Moon Shrine inscription as part of a larger breathing method.",
    voice: "Quiet, elliptical and patient; answers the question beneath the question.",
    values: ["restraint", "clarity", "patience"], boundaries: ["will not teach under coercion", "will not reward performative humility"],
    knowledge: ["Qi circulation", "Stillwater Grove", "Moon Shrine breathing clues"], storyIds: ["hermits-promise", "silent-vein"]
  },
  "shen-yue": {
    id: "shen-yue", canonicalName: "Shen Yue", publicIdentity: "Disgraced physician",
    background: "A physician who left imperial service after a medical decision was used to justify political violence.",
    motivation: "Preserve the knowledge needed to save lives without allowing it to become a weapon of court or sect.",
    fear: "A gifted but unprincipled cultivator gaining access to her medical inheritance.",
    secret: "She carries the final page of a forbidden meridian treatment record.",
    voice: "Cold, exacting and clinically precise; distrusts grand claims.",
    values: ["medical ethics", "competence", "privacy"], boundaries: ["will not reveal patient identities", "will not teach dangerous procedures to an unprepared student"],
    knowledge: ["advanced medicine", "meridian injuries", "White Crane Pavilion history"], storyIds: ["last-pulse"]
  },
  "mu-qing": {
    id: "mu-qing", canonicalName: "Mu Qing", publicIdentity: "Blind sword hermit",
    background: "A wandering sword master who abandoned titles and settled away from the sects.",
    motivation: "Find a successor who understands when not to draw a sword.",
    fear: "His art becoming a badge used to justify violence.",
    secret: "He once defeated the previous Sword Saint and refused the succession.",
    voice: "Sparse, exact and attentive to breath, footfall and intent.",
    values: ["restraint", "clarity", "responsibility"], boundaries: ["will not teach a killer who boasts of cruelty", "will not accept a title in exchange for instruction"],
    knowledge: ["sword intent", "old masters", "nameless sword lineage"], storyIds: ["sword-without-a-name"]
  },
  "qiao-forgemaster": {
    id: "qiao-forgemaster", canonicalName: "Qiao the Forgemaster", publicIdentity: "Retired weaponsmith",
    background: "A retired smith whose best work was made before a faction dispute ended his career.",
    motivation: "Finish a blade whose design requires a worthy purpose, not merely rare materials.",
    fear: "His craft being used to arm another purge.",
    secret: "He remembers the maker's mark on a broken sword associated with Mu Qing.",
    voice: "Blunt, tactile and exact about materials and workmanship.",
    values: ["craft", "honour", "patience"], boundaries: ["will not forge for indiscriminate violence", "will not work with stolen materials"],
    knowledge: ["weapon forging", "rare alloys", "old sword marks"], storyIds: ["sword-without-a-name"],
    identityReview: "possible-duplicate"
  },
  "abbess-lian": {
    id: "abbess-lian", canonicalName: "Abbess Lian", publicIdentity: "Keeper of the Ruined Moon Shrine",
    background: "A custodian of old records who remained after the shrine's influence faded.",
    motivation: "Keep dangerous history intact until someone can understand it responsibly.",
    fear: "The shrine's records being destroyed or selectively rewritten by a faction.",
    secret: "She knows the inscription is a fragment of a route to a sealed archive.",
    voice: "Ceremonial but not vague; speaks in careful distinctions and old sayings.",
    values: ["memory", "truth", "stewardship"], boundaries: ["will not surrender sealed records to force", "will not lie about what she does not know"],
    knowledge: ["Moon Shrine history", "inscriptions", "archive protocols"], storyIds: ["moon"]
  },
  "black-veil-envoy": {
    id: "black-veil-envoy", canonicalName: "Black Veil Envoy", publicIdentity: "Heavenly Demon intermediary",
    background: "An emissary navigating a succession struggle inside the Heavenly Demon faction.",
    motivation: "Identify capable people who can change the balance without exposing the faction's internal weakness.",
    fear: "A rival claimant using the succession crisis to fracture the palace.",
    secret: "The envoy's public assignment conceals a private test of competing candidates.",
    voice: "Polite, indirect and controlled; rarely makes a threat explicit.",
    values: ["leverage", "competence", "secrecy"], boundaries: ["will not reveal the true claimant without proof of loyalty", "will not tolerate public humiliation"],
    knowledge: ["faction protocols", "succession rumours", "coded messages"], storyIds: ["northern-marches"]
  }
};

export type DialogueTopic = "greeting" | "personal" | "rumour" | "quest" | "faction" | "history" | "trade" | "threat";
export type DialogueIntent = "ask" | "persuade" | "intimidate" | "deceive" | "offer" | "accuse";
export type DialogueContext = { topic: DialogueTopic; intent: DialogueIntent; fact?: string };
export type DialogueResult = { ok: boolean; text: string; tone: "warm" | "neutral" | "guarded" | "hostile"; trustDelta: number; reason: string };

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function validateNpcNarrativeRegistry(): string[] {
  const errors: string[] = [];
  const ids = Object.keys(npcNarrativeRegistry) as NpcId[];
  for (const id of ids) {
    const profile = npcNarrativeRegistry[id];
    if (!Object.hasOwn(npcCatalog, id)) errors.push(`Unknown NPC identity: ${id}`);
    if (!profile.canonicalName.trim() || !profile.background.trim() || !profile.motivation.trim()) errors.push(`Incomplete identity profile: ${id}`);
    for (const storyId of profile.storyIds) {
      if (!stories.some((story) => story.id === storyId) && !["last-pulse", "sword-without-a-name", "northern-marches"].includes(storyId)) {
        errors.push(`Unknown story reference ${storyId} on NPC ${id}`);
      }
    }
  }
  for (const id of Object.keys(npcCatalog)) if (!Object.hasOwn(npcNarrativeRegistry, id)) errors.push(`NPC missing narrative profile: ${id}`);
  return errors;
}

export function resolveNpcDialogue(save: Save, npcId: NpcId, context: DialogueContext): DialogueResult {
  const profile = npcNarrativeRegistry[npcId];
  const npc = npcCatalog[npcId];
  const affinity = save.relations[npcId] ?? save.npcStates[npcId]?.affinity ?? 0;
  const trust = save.npcStates[npcId]?.trust ?? 0;
  const hostile = affinity <= -20 || trust <= -30 || context.intent === "intimidate" || context.topic === "threat";
  const knownFact = context.fact ? save.flags.includes(context.fact) : false;
  const secretKnown = context.topic === "history" && knownFact;
  const tone: DialogueResult["tone"] = hostile ? "hostile" : affinity >= 20 && trust >= 10 ? "warm" : affinity < 0 ? "guarded" : "neutral";
  if (hostile) {
    return { ok: false, text: context.intent === "threat" || context.intent === "intimidate" ? `${profile.canonicalName} watches you without moving. “Threats are not proof.”` : `${profile.canonicalName} keeps the conversation brief. “We have nothing to discuss.”`, tone: "hostile", trustDelta: -2, reason: "The NPC's current trust and relationship state makes this interaction unwelcome." };
  }
  if (context.intent === "deceive" && !knownFact) {
    return { ok: false, text: `${profile.canonicalName} studies your explanation. “Your story has a gap.”`, tone: "guarded", trustDelta: -1, reason: "No authored supporting fact is available for this deception." };
  }
  if (secretKnown) {
    return { ok: true, text: `${profile.canonicalName} lowers their voice. “So you found the thread I hoped would stay buried. Ask carefully.”`, tone, trustDelta: 1, reason: "The player has an authored discovery flag relevant to this topic." };
  }
  if (context.intent === "persuade" && affinity + trust < 10) {
    return { ok: false, text: `${profile.canonicalName} considers your request, then declines. “You have not given me a reason to take that risk.”`, tone: "guarded", trustDelta: 0, reason: "Relationship evidence is below the authored persuasion threshold." };
  }
  if (context.topic === "personal" && affinity >= 10) {
    return { ok: true, text: `${profile.canonicalName} speaks more freely. ${profile.motivation}`, tone: "warm", trustDelta: 1, reason: "Positive relationship state permits personal disclosure." };
  }
  const line = context.topic === "rumour" ? `${profile.canonicalName} weighs the room before answering. “I know something of ${profile.knowledge[0]}, but rumours have a price.”`
    : context.topic === "faction" ? `${profile.canonicalName} answers carefully. “${npc.faction} has its own rules. Learn them before you choose a side.”`
    : context.topic === "history" ? `${profile.canonicalName} considers the question. “I know ${profile.knowledge[0]}. The rest is not mine to claim.”`
    : context.topic === "trade" ? `${profile.canonicalName} gives a small shrug. “A fair exchange begins with an honest offer.”`
    : context.topic === "quest" ? `${profile.canonicalName} looks toward the road. “There is work to be done, but you are free to refuse it.”`
    : context.topic === "threat" ? `${profile.canonicalName} steps back and remembers your manner.`
    : `${profile.canonicalName} acknowledges you. “Speak plainly. I will answer what I can.”`;
  return { ok: true, text: line, tone, trustDelta: 0, reason: "Authored fallback selected from topic, identity and current relationship context." };
}

export function applyDialogueResult(save: Save, npcId: NpcId, result: DialogueResult): Save {
  const next = structuredClone(save);
  const state = next.npcStates[npcId];
  if (state) {
    state.trust = clamp(state.trust + result.trustDelta, -100, 100);
    state.lastInteractionDay = next.day;
    state.memories = [...state.memories, `dialogue:${result.tone}:${next.day}`].slice(-40);
  }
  next.relations[npcId] = clamp((next.relations[npcId] ?? 0) + result.trustDelta, -100, 100);
  next.journal = [...next.journal, { id: `dialogue-${npcId}-${next.day}-${next.journal.length}`, day: next.day, title: `Spoke with ${profileName(npcId)}`, text: result.text }].slice(-200);
  return next;
}

function profileName(id: NpcId): string { return npcNarrativeRegistry[id].canonicalName; }

export function auditNarrativeStories(): string[] {
  const errors: string[] = [];
  for (const story of stories) {
    const nodeIds = new Set<string>();
    const choiceIds = new Set<string>();
    for (const node of story.nodes) {
      if (nodeIds.has(node.id)) errors.push(`Story ${story.id} has duplicate scene ID ${node.id}`);
      nodeIds.add(node.id);
      if (node.choices.length === 0) errors.push(`Story ${story.id} scene ${node.id} has no player response`);
      for (const choice of node.choices) {
        const key = `${node.id}:${choice.id}`;
        if (choiceIds.has(key)) errors.push(`Story ${story.id} has duplicate choice ID ${key}`);
        choiceIds.add(key);
      }
    }
    if (story.nodes.length === 0) {
      errors.push(`Story ${story.id} has no scenes`);
      continue;
    }
    const known = new Set(story.nodes.map((node) => node.id));
    for (const node of story.nodes) for (const choice of node.choices) {
      if (choice.next !== null && !known.has(choice.next)) errors.push(`Story ${story.id} choice ${node.id}:${choice.id} targets missing scene ${choice.next}`);
    }
    const visited = new Set<string>();
    const visit = (id: string) => {
      if (visited.has(id) || !known.has(id)) return;
      visited.add(id);
      const node = story.nodes.find((candidate) => candidate.id === id);
      if (node) for (const choice of node.choices) if (choice.next) visit(choice.next);
    };
    visit(story.nodes[0].id);
    for (const id of known) if (!visited.has(id)) errors.push(`Story ${story.id} scene ${id} is unreachable from entry ${story.nodes[0].id}`);
    if (!story.nodes.some((node) => node.choices.some((choice) => choice.next === null))) errors.push(`Story ${story.id} has no authored terminal choice`);
  }
  return errors;
}
