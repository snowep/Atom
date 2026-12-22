import type { NpcId } from "./engine";
import { GAME_MINUTES_PER_YEAR } from "./character-lifecycle";

export type PersonStatus = "resident" | "travelling" | "deceased" | "offstage";
export type PersonGender = "female" | "male" | "unspecified";

export type NpcIdentityRecord = {
  personId: string;
  npcId?: NpcId;
  givenName: string;
  familyName: string;
  ageAtWorldStart: number;
  gender: PersonGender;
  occupation: string;
  home: string;
  faction: string;
  householdId: string;
  status: PersonStatus;
  background: string;
};

export type FamilyLink =
  | { id: string; kind: "spouse"; personAId: string; personBId: string; sinceYear: number }
  | { id: string; kind: "parent-child"; parentId: string; childId: string; parentage: "biological" | "adoptive" }
  | { id: string; kind: "guardian"; guardianId: string; dependentId: string; sinceYear: number };

export type NpcFamilyTree = {
  person: NpcIdentityRecord;
  parents: NpcIdentityRecord[];
  spouses: NpcIdentityRecord[];
  siblings: NpcIdentityRecord[];
  children: NpcIdentityRecord[];
  guardians: NpcIdentityRecord[];
  dependents: NpcIdentityRecord[];
};

/** The authored age baseline is the opening year of the first playable region. */
export const REGION_ONE_WORLD_START_YEAR = 100;

export const regionOnePeople: NpcIdentityRecord[] = [
  { personId: "mei-rulan", npcId: "herbalist", givenName: "Mei", familyName: "Qinglan", ageAtWorldStart: 34, gender: "female", occupation: "Willowbank herbalist", home: "village", faction: "willowbank", householdId: "rulan-household", status: "resident", background: "Raised in a family of village healers, Mei apprenticed with her mother and grandmother before taking responsibility for Willowbank's herb store. She treats martial disciples and farmers by the same standards and keeps careful notes on unfamiliar injuries." },
  { personId: "lin-zhen", npcId: "grandmother", givenName: "Lin", familyName: "Yueqin", ageAtWorldStart: 67, gender: "female", occupation: "Retired village weaver and household elder", home: "village", faction: "willowbank", householdId: "lin-household", status: "resident", background: "A widow who kept the Lin household together through lean harvests and the loss of her husband. She distrusts martial glory because she has seen how easily a family pays for another person's ambition." },
  { personId: "lin-hao", npcId: "lin", givenName: "Lin", familyName: "Zhaoyu", ageAtWorldStart: 13, gender: "male", occupation: "Herbalist apprentice", home: "village", faction: "willowbank", householdId: "lin-household", status: "resident", background: "A bright, impatient village boy who studies plants under Mei. He ties red thread along paths to remember safe routes and wants to become useful before the adults decide he is ready." },
  { personId: "zhao-ren", npcId: "gatekeeper", givenName: "Zhao", familyName: "Shouyi", ageAtWorldStart: 48, gender: "male", occupation: "Azure Mountain outer gatekeeper", home: "sect", faction: "azure-sect", householdId: "zhao-household", status: "resident", background: "Born to a family of border clerks, Zhao entered the sect as a practical young retainer rather than a gifted fighter. Years of gate duty taught him that judgement and consistency protect a sect as surely as sword skill." },
  { personId: "guo-ming", npcId: "outer-disciple", givenName: "Bai", familyName: "Cheng’an", ageAtWorldStart: 19, gender: "male", occupation: "Azure Mountain outer-court disciple", home: "sect", faction: "azure-sect", householdId: "guo-household", status: "resident", background: "The second child of a modest travelling family, Guo joined the outer court on a scholarship. He trains after curfew because he fears that one poor season will send him back to a life of carrying freight." },
  { personId: "han-qiu", npcId: "instructor", givenName: "Han", familyName: "Zhengyuan", ageAtWorldStart: 43, gender: "male", occupation: "Outer-court martial instructor", home: "sect", faction: "azure-sect", householdId: "han-household", status: "resident", background: "A former expedition disciple whose career ended after a teammate was injured by an uncontrolled technique. Han now teaches foundations, restraint and recovery before allowing students to pursue advanced forms." },
  { personId: "duan-kai", npcId: "market-trader", givenName: "Guo", familyName: "Wenchang", ageAtWorldStart: 36, gender: "male", occupation: "Independent market broker", home: "market", faction: "merchant-guild", householdId: "duan-household", status: "travelling", background: "A second-generation broker who learned to read ledgers, bargaining habits and caravan schedules from his parents. He trades in reliable information as carefully as he trades in goods." },
  { personId: "chen-rui", npcId: "caravan-scout", givenName: "Lu", familyName: "Rui'an", ageAtWorldStart: 28, gender: "male", occupation: "Jade River caravan scout", home: "river-town", faction: "merchant-guild", householdId: "chen-household", status: "travelling", background: "Raised around ferry crews, Rui knows the river by its sounds and seasonal moods. He became a scout after a flood separated his family caravan and taught him the cost of an unverified route report." },
  { personId: "qiao-de", npcId: "mine-foreman", givenName: "Qiao", familyName: "Shide", ageAtWorldStart: 64, gender: "male", occupation: "Retired mine foreman", home: "abandoned-mine", faction: "independent", householdId: "qiao-de-household", status: "resident", background: "A veteran tunnel foreman who closed the lower mine after hearing the abandoned Qi vein shift beneath the supports. He keeps old survey notes because he believes the mountain's warning was ignored once already." },
  { personId: "wei-cang", npcId: "grove-hermit", givenName: "Mo", familyName: "Cangshan", ageAtWorldStart: 58, gender: "male", occupation: "Reclusive cultivator", home: "hidden-grove", faction: "independent", householdId: "wei-household", status: "resident", background: "Once a respected instructor, Wei withdrew after a student used a breathing method to overpower weaker disciples. His seclusion is an attempt to preserve a teaching without preserving the institution that misused it." },
  { personId: "shen-yue", npcId: "shen-yue", givenName: "Shen", familyName: "Wenyue", ageAtWorldStart: 32, gender: "female", occupation: "Disgraced physician", home: "shrine", faction: "independent", householdId: "shen-household", status: "travelling", background: "Trained in the White Crane medical tradition, Shen left imperial service after a treatment record was used to legitimise a political execution. She now protects medical knowledge from people who confuse access with entitlement." },
  { personId: "mu-qing", npcId: "mu-qing", givenName: "Mu", familyName: "Qingxuan", ageAtWorldStart: 61, gender: "male", occupation: "Blind sword hermit", home: "hidden-grove", faction: "independent", householdId: "mu-household", status: "travelling", background: "A former sword-lineage heir who refused succession after defeating the reigning Sword Saint. He lost his sight later in life and learned to read intent through breath, footfall and the movement of air." },
  { personId: "qiao-wen", npcId: "qiao-forgemaster", givenName: "Qiao", familyName: "Tiehan", ageAtWorldStart: 59, gender: "male", occupation: "Retired weaponsmith", home: "abandoned-mine", faction: "independent", householdId: "qiao-wen-household", status: "resident", background: "A weaponsmith whose career ended when a faction patron demanded blades for a purge. He still works on difficult repairs, but accepts commissions only when he understands what the weapon is meant to protect." },
  { personId: "lian-shuying", npcId: "abbess-lian", givenName: "Lian", familyName: "Huizhen", ageAtWorldStart: 55, gender: "female", occupation: "Keeper of the Ruined Moon Shrine", home: "shrine", faction: "moon-shrine", householdId: "lian-household", status: "resident", background: "A record keeper who remained after the Moon Shrine lost its influence. She was trained to preserve competing accounts rather than erase contradictions, which is why factions distrust her archive." },
  { personId: "xue-yan", npcId: "black-veil-envoy", givenName: "Yan", familyName: "Wusheng", ageAtWorldStart: 29, gender: "unspecified", occupation: "Heavenly Demon intermediary", home: "mountain-pass", faction: "independent", householdId: "xue-household", status: "travelling", background: "An envoy raised among border settlements where loyalties changed with the season. Xue earned a place in the Heavenly Demon network through negotiation and careful observation rather than public martial victories." },

  { personId: "lin-shun", givenName: "Lin", familyName: "Shun", ageAtWorldStart: 72, gender: "male", occupation: "Deceased village carpenter", home: "village", faction: "willowbank", householdId: "lin-household", status: "deceased", background: "Lin Zhen's late husband and a village carpenter remembered for repairing homes after storms." },
  { personId: "lin-wei", givenName: "Lin", familyName: "Wei", ageAtWorldStart: 41, gender: "male", occupation: "Caravan porter", home: "river-road", faction: "independent", householdId: "lin-wei-household", status: "offstage", background: "Lin Zhen's son and Lin Hao's father. He works seasonal caravan routes and is away from Willowbank when the opening story begins." },
  { personId: "chen-xia", givenName: "Chen", familyName: "Xia", ageAtWorldStart: 39, gender: "female", occupation: "Travelling cloth merchant", home: "river-road", faction: "merchant-guild", householdId: "lin-wei-household", status: "offstage", background: "Lin Hao's mother. She travels with her husband on long trade routes and entrusted her son's day-to-day care to Lin Zhen while they are away." }
];

export const regionOneFamilyLinks: FamilyLink[] = [
  { id: "lin-zhen-lin-shun-marriage", kind: "spouse", personAId: "lin-zhen", personBId: "lin-shun", sinceYear: 55 },
  { id: "lin-zhen-lin-wei-parent", kind: "parent-child", parentId: "lin-zhen", childId: "lin-wei", parentage: "biological" },
  { id: "lin-shun-lin-wei-parent", kind: "parent-child", parentId: "lin-shun", childId: "lin-wei", parentage: "biological" },
  { id: "lin-wei-chen-xia-marriage", kind: "spouse", personAId: "lin-wei", personBId: "chen-xia", sinceYear: 81 },
  { id: "lin-wei-lin-hao-parent", kind: "parent-child", parentId: "lin-wei", childId: "lin-hao", parentage: "biological" },
  { id: "chen-xia-lin-hao-parent", kind: "parent-child", parentId: "chen-xia", childId: "lin-hao", parentage: "biological" }
];

export function getNpcBirthYear(person: NpcIdentityRecord): number {
  return REGION_ONE_WORLD_START_YEAR - person.ageAtWorldStart;
}

export function getNpcAgeAtGameMinute(person: NpcIdentityRecord, currentGameMinute: number): number {
  if (!Number.isSafeInteger(currentGameMinute) || currentGameMinute < 0) throw new Error("Current game minute must be a non-negative safe integer.");
  return person.ageAtWorldStart + Math.floor(currentGameMinute / GAME_MINUTES_PER_YEAR);
}

export function validateFamilyGraph(people: readonly NpcIdentityRecord[], links: readonly FamilyLink[]): string[] {
  const errors: string[] = [];
  const byId = new Map<string, NpcIdentityRecord>();
  const npcIds = new Set<NpcId>();
  for (const person of people) {
    if (!person.personId.trim()) errors.push("Person IDs must not be empty.");
    if (byId.has(person.personId)) errors.push(`Duplicate person ID: ${person.personId}`);
    byId.set(person.personId, person);
    if (person.npcId && npcIds.has(person.npcId)) errors.push(`Duplicate runtime NPC identity: ${person.npcId}`);
    if (person.npcId) npcIds.add(person.npcId);
    if (!person.givenName.trim() || !person.familyName.trim()) errors.push(`Person ${person.personId} must have a given and family name.`);
    if (!Number.isSafeInteger(person.ageAtWorldStart) || person.ageAtWorldStart < 0) errors.push(`Person ${person.personId} has an invalid opening age.`);
  }

  const parentEdges = new Map<string, string[]>();
  const spousePairs = new Set<string>();
  const linkIds = new Set<string>();
  for (const link of links) {
    if (!link.id.trim()) errors.push("Family link IDs must not be empty.");
    if (linkIds.has(link.id)) errors.push(`Duplicate family link ID: ${link.id}`);
    linkIds.add(link.id);
    const endpoints = link.kind === "spouse" ? [link.personAId, link.personBId] : link.kind === "parent-child" ? [link.parentId, link.childId] : [link.guardianId, link.dependentId];
    if (endpoints.some((id) => !byId.has(id))) { errors.push(`Family link ${link.id} references an unknown person.`); continue; }
    if (endpoints[0] === endpoints[1]) errors.push(`Family link ${link.id} cannot connect a person to themselves.`);
    if (link.kind === "spouse") {
      const pair = [link.personAId, link.personBId].sort().join(":");
      if (spousePairs.has(pair)) errors.push(`Duplicate spouse link: ${link.id}`);
      spousePairs.add(pair);
      const yearsBeforeStart = REGION_ONE_WORLD_START_YEAR - link.sinceYear;
      if (!Number.isSafeInteger(link.sinceYear) || link.sinceYear < 0 || link.sinceYear > REGION_ONE_WORLD_START_YEAR) errors.push(`Spouse link ${link.id} has an invalid marriage year.`);
      if (byId.get(link.personAId)!.ageAtWorldStart - yearsBeforeStart < 18 || byId.get(link.personBId)!.ageAtWorldStart - yearsBeforeStart < 18) errors.push(`Spouse link ${link.id} includes a person below adult age when the marriage began.`);
    }
    if (link.kind === "parent-child") {
      const parents = parentEdges.get(link.childId) ?? [];
      parents.push(link.parentId);
      parentEdges.set(link.childId, parents);
      if (byId.get(link.parentId)!.ageAtWorldStart <= byId.get(link.childId)!.ageAtWorldStart) errors.push(`Parent ${link.parentId} must be older than child ${link.childId} at world start.`);
    }
  }

  const visiting = new Set<string>(), visited = new Set<string>();
  const hasCycle = (personId: string): boolean => {
    if (visiting.has(personId)) return true;
    if (visited.has(personId)) return false;
    visiting.add(personId);
    for (const parentId of parentEdges.get(personId) ?? []) if (hasCycle(parentId)) return true;
    visiting.delete(personId); visited.add(personId); return false;
  };
  for (const person of byId.keys()) if (hasCycle(person)) { errors.push("Parent-child relationships must not contain cycles."); break; }
  return errors;
}

export function getNpcFamilyTree(personId: string, people: readonly NpcIdentityRecord[], links: readonly FamilyLink[]): NpcFamilyTree {
  const byId = new Map(people.map((person) => [person.personId, person]));
  const person = byId.get(personId);
  if (!person) throw new Error(`Unknown person: ${personId}`);
  const parentChildLinks = links.filter((link): link is Extract<FamilyLink, { kind: "parent-child" }> => link.kind === "parent-child");
  const spouseLinks = links.filter((link): link is Extract<FamilyLink, { kind: "spouse" }> => link.kind === "spouse");
  const guardianLinks = links.filter((link): link is Extract<FamilyLink, { kind: "guardian" }> => link.kind === "guardian");
  const parents = parentChildLinks.filter((link) => link.childId === personId).map((link) => byId.get(link.parentId)!).filter(Boolean);
  const parentIds = new Set(parents.map((entry) => entry.personId));
  const siblings = people.filter((candidate) => candidate.personId !== personId && parentChildLinks.some((link) => link.childId === candidate.personId && parentIds.has(link.parentId)));
  const spouses = spouseLinks.filter((link) => link.personAId === personId || link.personBId === personId).map((link) => byId.get(link.personAId === personId ? link.personBId : link.personAId)!).filter(Boolean);
  const children = parentChildLinks.filter((link) => link.parentId === personId).map((link) => byId.get(link.childId)!).filter(Boolean);
  const guardians = guardianLinks.filter((link) => link.dependentId === personId).map((link) => byId.get(link.guardianId)!).filter(Boolean);
  const dependents = guardianLinks.filter((link) => link.guardianId === personId).map((link) => byId.get(link.dependentId)!).filter(Boolean);
  return { person, parents, spouses, siblings, children, guardians, dependents };
}
