import {
  FACTIONS,
  PLAYER_CLASSES,
  PROFESSIONS,
  CULTIVATION_REALMS,
  type PlayerClassId,
  type ProfessionId,
  type UnlockRequirement,
} from "./player-content";
import { playerContentProfileFromSave } from "./player-content-profile";
import {
  attemptSkillCheck,
  factionCatalog,
  npcCatalog,
  npcsAtLocation,
  places,
  type FactionId,
  type NpcId,
  type Place,
  type Save,
} from "./engine";
import {
  applyDialogueResult,
  npcNarrativeRegistry,
  resolveNpcDialogue,
  type DialogueResult,
  type DialogueTopic,
} from "./narrative-registry";

export type FactionRankSnapshot = {
  id: string;
  name: string;
  reputation: number;
  rank: string;
  nextRank: string | null;
  progressToNext: number | null;
  progressPercent: number;
};

export function getFactionRankSnapshot(save: Save, factionId = save.factionId): FactionRankSnapshot | null {
  const faction = FACTIONS.find((entry) => entry.id === factionId);
  if (!faction) return null;
  const reputation = Math.max(0, Math.min(1000, Math.floor(save.factionReputation[faction.id] ?? 0)));
  let rankIndex = 0;
  for (let index = 1; index < faction.rankThresholds.length; index += 1) {
    if (reputation >= faction.rankThresholds[index]) rankIndex = index;
    else break;
  }
  const currentThreshold = faction.rankThresholds[rankIndex];
  const nextThreshold = faction.rankThresholds[rankIndex + 1];
  const progressPercent = nextThreshold === undefined ? 100 : Math.max(0, Math.min(100, ((reputation - currentThreshold) / Math.max(1, nextThreshold - currentThreshold)) * 100));
  return {
    id: faction.id,
    name: faction.name,
    reputation,
    rank: faction.ranks[rankIndex],
    nextRank: faction.ranks[rankIndex + 1] ?? null,
    progressToNext: nextThreshold === undefined ? null : Math.max(0, nextThreshold - reputation),
    progressPercent,
  };
}

export function getTerritoryGovernance(save: Save) {
  return (Object.entries(save.territories) as [Place, Save["territories"][Place]][]).map(([place, state]) => ({
    id: place,
    name: places[place].name,
    controller: factionCatalog[state.controller].name,
    standing: save.factionStanding[state.controller] ?? 0,
    pressure: state.pressure,
    stability: state.stability,
    contested: state.contested,
  }));
}

export type ConversationChoiceId =
  | "work"
  | "rumour"
  | "faction"
  | "history"
  | "personal"
  | "persuade"
  | "insight"
  | "intimidate";

export type ConversationChoice = {
  id: ConversationChoiceId;
  label: string;
  topic: DialogueTopic;
};

export type ConversationCheck = {
  skill: "persuasion" | "insight" | "intimidation" | "deception";
  roll: number;
  modifier: number;
  total: number;
  difficulty: number;
  success: boolean;
};

export function getNpcConversationChoices(save: Save, npcId: NpcId): ConversationChoice[] {
  if (!npcsAtLocation(save).some((person) => person.id === npcId)) return [];
  const state = save.npcStates[npcId];
  const affinity = save.relations[npcId] ?? state.affinity;
  const trust = state.trust;
  const choices: ConversationChoice[] = [
    { id: "work", label: "Ask about their work", topic: "quest" },
    { id: "rumour", label: "Ask for a rumour", topic: "rumour" },
    { id: "faction", label: "Ask about their faction", topic: "faction" },
    { id: "history", label: "Ask about local history", topic: "history" },
  ];
  if (affinity + trust >= 10) choices.push({ id: "personal", label: "Ask about their past", topic: "personal" });
  choices.push(
    { id: "persuade", label: "Persuade · Persuasion check", topic: "quest" },
    { id: "insight", label: "Read their expression · Insight check", topic: "history" },
    { id: "intimidate", label: "Pressure them · Intimidation check", topic: "threat" },
  );
  return choices;
}

export type ConversationResolution = {
  save: Save;
  result: DialogueResult;
  check?: ConversationCheck;
};

export function resolveNpcConversationChoice(
  save: Save,
  npcId: NpcId,
  choiceId: ConversationChoiceId,
): ConversationResolution {
  const available = getNpcConversationChoices(save, npcId);
  const choice = available.find((entry) => entry.id === choiceId);
  if (!choice) {
    return {
      save,
      result: { ok: false, text: "That response is not available in this conversation.", tone: "neutral", trustDelta: 0, reason: "The NPC is absent or the response is unavailable." },
    };
  }

  const npc = npcNarrativeRegistry[npcId];
  if (choiceId === "persuade" || choiceId === "insight" || choiceId === "intimidate") {
    const skill = choiceId === "persuade" ? "persuasion" : choiceId === "insight" ? "insight" : "intimidation";
    const difficulty = choiceId === "insight" ? 12 : choiceId === "persuade" ? 13 : 14;
    const check = attemptSkillCheck(save, skill, difficulty);
    const checkSummary: ConversationCheck = {
      skill,
      roll: check.roll,
      modifier: check.modifier,
      total: check.total,
      difficulty: check.difficulty,
      success: check.success,
    };

    if (choiceId === "insight") {
      const result: DialogueResult = check.success
        ? { ok: true, text: `You read the concern behind ${npc.canonicalName}'s words: ${npc.motivation}`, tone: "warm", trustDelta: 1, reason: "A successful Insight check reveals the NPC's authored motivation." }
        : { ok: false, text: `${npc.canonicalName} notices your scrutiny and gives nothing away.`, tone: "guarded", trustDelta: 0, reason: "The Insight check did not reach its difficulty class." };
      return { save: applyConversationConsequences(check.save, npcId, result, "history"), result, check: checkSummary };
    }

    if (choiceId === "persuade") {
      if (check.success) {
        const result = resolveNpcDialogue(check.save, npcId, { topic: "quest", intent: "persuade" });
        return { save: applyConversationConsequences(check.save, npcId, result, "quest"), result, check: checkSummary };
      }
      const result: DialogueResult = { ok: false, text: `${npc.canonicalName} considers your appeal, then declines. “You have not persuaded me.”`, tone: "guarded", trustDelta: -1, reason: "The Persuasion check failed." };
      return { save: applyDialogueResult(check.save, npcId, result, "quest"), result, check: checkSummary };
    }

    const result: DialogueResult = check.success
      ? { ok: true, text: `${npc.canonicalName} falls silent under your pressure, but will remember the insult.`, tone: "hostile", trustDelta: -3, reason: "The Intimidation check succeeded, but damaged the relationship." }
      : { ok: false, text: `${npc.canonicalName} refuses to be cowed. The exchange worsens the relationship.`, tone: "hostile", trustDelta: -2, reason: "The Intimidation check failed." };
    return { save: applyConversationConsequences(check.save, npcId, result, "threat"), result, check: checkSummary };
  }

  const result = resolveNpcDialogue(save, npcId, { topic: choice.topic, intent: "ask" });
  let nextSave = applyConversationConsequences(save, npcId, result, choice.topic);

  // The active campaign stores the route in the NPC's authored response and the same persistent world state.
  if (
    npcId === "grandmother"
    && choiceId === "rumour"
    && save.progress.herbalist === "start"
    && !save.flags.includes("heard-grandmother")
    && result.ok
  ) {
    nextSave = structuredClone(nextSave);
    nextSave.progress.herbalist = "trail";
    nextSave.flags = [...new Set([...nextSave.flags, "heard-grandmother", "heard-woodcutter"])];
    nextSave.relations.grandmother = Math.min(100, (nextSave.relations.grandmother ?? 0) + 3);
    nextSave.npcStates.grandmother.affinity = Math.min(100, nextSave.npcStates.grandmother.affinity + 3);
    nextSave.npcStates.grandmother.memories = [
      ...nextSave.npcStates.grandmother.memories,
      "story:herbalist:ask",
    ].slice(-100);
    nextSave.journal = [
      ...nextSave.journal,
      {
        id: `campaign-herbalist-route-${nextSave.day}-${nextSave.journal.length}`,
        day: nextSave.day,
        title: "Lin's Last Route",
        text: "Lin Yueqin told you that Lin took the lower bamboo path toward the Ruined Moon Shrine and marked turns with red thread.",
      },
    ].slice(-200);
  }

  return { save: nextSave, result };
}

function applyConversationConsequences(save: Save, npcId: NpcId, result: DialogueResult, topic: DialogueTopic): Save {
  const next = applyDialogueResult(save, npcId, result, topic);
  if (result.ok && result.trustDelta > 0) {
    const factionId = npcCatalog[npcId].faction;
    next.factionStanding[factionId] = Math.min(100, (next.factionStanding[factionId] ?? 0) + 1);
    if (factionId === save.factionId && Object.hasOwn(next.factionReputation, factionId)) {
      next.factionReputation[factionId] = Math.min(1000, (next.factionReputation[factionId] ?? 0) + 1);
    }
  }
  return next;
}

export type DynamicQuestId = `npc-trust:${string}` | `territory-stability:${string}`;
type DynamicQuestRecord = {
  status: "accepted" | "claimed";
  baseline: number;
  controller?: FactionId;
};

export type DynamicQuestOffer = {
  id: DynamicQuestId;
  title: string;
  giver: string;
  description: string;
  progress: number;
  target: number;
  status: "available" | "accepted" | "ready" | "claimed";
};

const dynamicQuestKey = (id: DynamicQuestId) => `dynamic-quest:${id}`;

function readDynamicQuestRecord(save: Save, id: DynamicQuestId): DynamicQuestRecord | null {
  const raw = save.progress[dynamicQuestKey(id)];
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<DynamicQuestRecord>;
    if ((parsed.status !== "accepted" && parsed.status !== "claimed") || !Number.isFinite(parsed.baseline)) return null;
    return parsed as DynamicQuestRecord;
  } catch {
    return null;
  }
}

function territoryQuestIsReady(save: Save, place: Place, record: DynamicQuestRecord): boolean {
  const current = save.territories[place];
  return current.controller !== record.controller || current.pressure <= record.baseline - 5;
}

function npcQuestIsReady(save: Save, npcId: NpcId, record: DynamicQuestRecord): boolean {
  const trust = save.npcStates[npcId]?.trust ?? 0;
  return trust >= Math.max(10, record.baseline + 5);
}

/** Offers are derived from current world state; accepted contracts are retained in Save.progress. */
export function getDynamicQuestOffers(save: Save): DynamicQuestOffer[] {
  const offers: DynamicQuestOffer[] = [];
  const presentNpcIds = new Set(npcsAtLocation(save).map((person) => person.id));
  for (const npcId of Object.keys(npcCatalog) as NpcId[]) {
    const id: DynamicQuestId = `npc-trust:${npcId}`;
    const record = readDynamicQuestRecord(save, id);
    const trust = save.npcStates[npcId].trust;
    const npcName = npcCatalog[npcId].name;
    if (!record && presentNpcIds.has(npcId) && trust < 15) {
      offers.push({
        id,
        title: `Earn the trust of ${npcName}`,
        giver: npcName,
        description: "Build a genuine relationship through conversation and successful social checks.",
        progress: 0,
        target: Math.max(10, trust + 5) - trust,
        status: "available",
      });
    } else if (record) {
      offers.push({
        id,
        title: `Earn the trust of ${npcName}`,
        giver: npcName,
        description: "Build a genuine relationship through conversation and successful social checks.",
        progress: Math.max(0, trust - record.baseline),
        target: Math.max(10, record.baseline + 5) - record.baseline,
        status: record.status === "claimed" ? "claimed" : npcQuestIsReady(save, npcId, record) ? "ready" : "accepted",
      });
    }
  }

  for (const [place, territory] of Object.entries(save.territories) as [Place, Save["territories"][Place]][]) {
    const id: DynamicQuestId = `territory-stability:${place}`;
    const record = readDynamicQuestRecord(save, id);
    if (!record && territory.pressure >= 60) {
      offers.push({
        id,
        title: `Restore stability in ${places[place].name}`,
        giver: factionCatalog[territory.controller].name,
        description: "Reduce local pressure or change control of the territory through the world systems.",
        progress: 0,
        target: 5,
        status: "available",
      });
    } else if (record) {
      offers.push({
        id,
        title: `Restore stability in ${places[place].name}`,
        giver: factionCatalog[record.controller ?? territory.controller].name,
        description: "Reduce local pressure or change control of the territory through the world systems.",
        progress: territory.controller !== record.controller ? 5 : Math.max(0, record.baseline - territory.pressure),
        target: 5,
        status: record.status === "claimed" ? "claimed" : territoryQuestIsReady(save, place, record) ? "ready" : "accepted",
      });
    }
  }
  return offers.filter((offer) => offer.status !== "claimed").sort((a, b) => a.title.localeCompare(b.title));
}

export function acceptDynamicQuest(save: Save, id: DynamicQuestId): { save: Save; ok: boolean; message: string } {
  const offer = getDynamicQuestOffers(save).find((entry) => entry.id === id && entry.status === "available");
  if (!offer) return { save, ok: false, message: "That request is no longer available." };
  const next = structuredClone(save);
  if (id.startsWith("npc-trust:")) {
    const npcId = id.slice("npc-trust:".length) as NpcId;
    next.progress[dynamicQuestKey(id)] = JSON.stringify({ status: "accepted", baseline: next.npcStates[npcId].trust });
  } else {
    const place = id.slice("territory-stability:".length) as Place;
    const territory = next.territories[place];
    next.progress[dynamicQuestKey(id)] = JSON.stringify({ status: "accepted", baseline: territory.pressure, controller: territory.controller });
  }
  next.journal = [...next.journal, { id: `dynamic-quest-accepted-${id}-${next.day}`, day: next.day, title: "Request accepted", text: offer.title }].slice(-200);
  return { save: next, ok: true, message: `Accepted: ${offer.title}.` };
}

export function claimDynamicQuest(save: Save, id: DynamicQuestId): { save: Save; ok: boolean; message: string } {
  const record = readDynamicQuestRecord(save, id);
  if (!record || record.status !== "accepted") return { save, ok: false, message: "Accept the request before claiming its reward." };
  const ready = id.startsWith("npc-trust:")
    ? npcQuestIsReady(save, id.slice("npc-trust:".length) as NpcId, record)
    : territoryQuestIsReady(save, id.slice("territory-stability:".length) as Place, record);
  if (!ready) return { save, ok: false, message: "The request's objective is not complete yet." };
  const next = structuredClone(save);
  next.progress[dynamicQuestKey(id)] = JSON.stringify({ ...record, status: "claimed" });
  const reward = id.startsWith("npc-trust:") ? 20 : 30;
  next.coins += reward;
  next.reputation += 2;
  next.journal = [...next.journal, { id: `dynamic-quest-completed-${id}-${next.day}`, day: next.day, title: "Request completed", text: `${id}. Received ${reward} coins and 2 reputation.` }].slice(-200);
  return { save: next, ok: true, message: `Request completed. Received ${reward} coins and 2 reputation.` };
}

export type UnlockableContent = {
  classes: Array<{ id: PlayerClassId; name: string; description: string; unlocked: boolean }>;
  professions: Array<{ id: ProfessionId; name: string; description: string; unlocked: boolean }>;
  nextRealm: { id: string; name: string; breakthrough: string } | null;
  cultivationProgress: number;
  cultivationXpToNextStage: number;
};

export function getUnlockableContent(save: Save): UnlockableContent {
  const profile = playerContentProfileFromSave(save);
  const availableClassIds = new Set(PLAYER_CLASSES.filter((entry) =>
    entry.unlock.every((requirement: UnlockRequirement) => {
      switch (requirement.kind) {
        case "flag": return profile.flags.includes(requirement.id);
        case "quest": return profile.completedQuests.includes(requirement.id);
        case "npc-trust": return (profile.npcTrust[requirement.npcId] ?? 0) >= requirement.minimum;
        case "skill": return (profile.skills[requirement.skillId] ?? 0) >= requirement.minimum;
        case "realm": {
          const current = CULTIVATION_REALMS.find((realm) => realm.id === profile.realmId);
          const needed = CULTIVATION_REALMS.find((realm) => realm.id === requirement.minimumRealmId);
          return Boolean(current && needed && current.order >= needed.order);
        }
        case "faction-reputation": return (profile.factionReputation[requirement.factionId] ?? 0) >= requirement.minimum;
        case "herb-knowledge": return profile.knownHerbs.includes(requirement.herbId);
      }
    }),
  ).map((entry) => entry.id));
  const availableProfessionIds = new Set(PROFESSIONS.filter((entry) =>
    entry.unlock.every((requirement: UnlockRequirement) => {
      switch (requirement.kind) {
        case "flag": return profile.flags.includes(requirement.id);
        case "quest": return profile.completedQuests.includes(requirement.id);
        case "npc-trust": return (profile.npcTrust[requirement.npcId] ?? 0) >= requirement.minimum;
        case "skill": return (profile.skills[requirement.skillId] ?? 0) >= requirement.minimum;
        case "realm": {
          const current = CULTIVATION_REALMS.find((realm) => realm.id === profile.realmId);
          const needed = CULTIVATION_REALMS.find((realm) => realm.id === requirement.minimumRealmId);
          return Boolean(current && needed && current.order >= needed.order);
        }
        case "faction-reputation": return (profile.factionReputation[requirement.factionId] ?? 0) >= requirement.minimum;
        case "herb-knowledge": return profile.knownHerbs.includes(requirement.herbId);
      }
    }),
  ).map((entry) => entry.id));
  const currentRealm = CULTIVATION_REALMS.find((entry) => entry.id === save.cultivationRealmId);
  const currentRealmIndex = CULTIVATION_REALMS.findIndex((entry) => entry.id === save.cultivationRealmId);
  const nextRealm = currentRealmIndex < 0 ? null : CULTIVATION_REALMS[currentRealmIndex + 1] ?? null;
  return {
    classes: PLAYER_CLASSES.map((entry) => ({ id: entry.id, name: entry.name, description: entry.description, unlocked: availableClassIds.has(entry.id) })),
    professions: PROFESSIONS.map((entry) => ({ id: entry.id, name: entry.name, description: entry.description, unlocked: availableProfessionIds.has(entry.id) })),
    nextRealm: currentRealm && nextRealm ? { id: nextRealm.id, name: nextRealm.name, breakthrough: nextRealm.breakthrough } : null,
    cultivationProgress: Math.max(0, Math.min(99, save.cultivation)),
    cultivationXpToNextStage: 100 - Math.max(0, Math.min(99, save.cultivation)),
  };
}

export function unlockPlayerPath(save: Save, kind: "class" | "profession", id: string): { save: Save; ok: boolean; message: string } {
  const options = getUnlockableContent(save);
  const next = structuredClone(save);
  if (kind === "class") {
    const entry = options.classes.find((item) => item.id === id && item.unlocked);
    if (!entry) return { save, ok: false, message: "The class requirements have not been met." };
    const definition = PLAYER_CLASSES.find((item) => item.id === id)!;
    next.classId = definition.id;
    if (!next.techniques.includes(definition.startingTechnique)) next.techniques.push(definition.startingTechnique);
    next.flags = [...new Set([...next.flags, `unlocked-class:${id}`])];
    next.journal = [...next.journal, { id: `class-unlocked-${id}-${next.day}`, day: next.day, title: "Martial path advanced", text: `${definition.name} is now your active class.` }].slice(-200);
    return { save: next, ok: true, message: `${definition.name} is now your active class.` };
  }
  const entry = options.professions.find((item) => item.id === id && item.unlocked);
  if (!entry) return { save, ok: false, message: "The profession requirements have not been met." };
  const definition = PROFESSIONS.find((item) => item.id === id)!;
  if (!next.professionIds.includes(definition.id)) next.professionIds.push(definition.id);
  next.professionProgress[definition.id] = Math.max(1, next.professionProgress[definition.id] ?? 0);
  next.flags = [...new Set([...next.flags, `unlocked-profession:${id}`])];
  next.journal = [...next.journal, { id: `profession-unlocked-${id}-${next.day}`, day: next.day, title: "Profession learned", text: `${definition.name} is now part of your profession list.` }].slice(-200);
  return { save: next, ok: true, message: `${definition.name} has been added to your professions.` };
}

/** A D20 bonus-action feint grants advantage on the next attack in this round. */
export function performCombatFeint(save: Save): { save: Save; ok: boolean; message: string; check?: ConversationCheck } {
  const fight = save.combat;
  if (!fight || save.health <= 0) return { save, ok: false, message: "A feint is only available during an active combat turn." };
  const round = fight.round;
  const usedKey = `combat-bonus-used:${round}`;
  if (save.progress[usedKey] === "1") return { save, ok: false, message: "Your bonus action has already been used this round." };
  const target = fight.enemies?.find((enemy) => enemy.id === fight.targetId && enemy.health > 0);
  const targetDefense = target?.defense ?? fight.enemyDefense;
  const check = attemptSkillCheck(save, "deception", Math.max(10, targetDefense));
  const next = structuredClone(check.save);
  next.progress[usedKey] = "1";
  if (check.success) next.flags = [...new Set([...next.flags, `combat-advantage-next-attack:${round}`])];
  const checkSummary: ConversationCheck = { skill: "deception", roll: check.roll, modifier: check.modifier, total: check.total, difficulty: check.difficulty, success: check.success };
  const message = check.success
    ? `Feint succeeds: Deception ${check.roll} ${check.modifier >= 0 ? "+" : ""}${check.modifier} = ${check.total} vs DC ${check.difficulty}. Your next attack this round has advantage.`
    : `Feint fails: Deception ${check.roll} ${check.modifier >= 0 ? "+" : ""}${check.modifier} = ${check.total} vs DC ${check.difficulty}. Your bonus action is spent.`;
  next.journal = [...next.journal, { id: `combat-feint-${round}-${next.journal.length}`, day: next.day, title: "Combat feint", text: message }].slice(-200);
  return { save: next, ok: true, message, check: checkSummary };
}

export function territoryFactionLabel(factionId: FactionId): string {
  return factionCatalog[factionId]?.name ?? factionId;
}
