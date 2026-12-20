import assert from "node:assert/strict";
import test from "node:test";
import { getNpcAgeAtGameMinute, getNpcBirthYear, getNpcFamilyTree, regionOneFamilyLinks, regionOnePeople, validateFamilyGraph } from "./npc-society";
import { GAME_MINUTES_PER_YEAR } from "./character-lifecycle";

test("Region 1 has a complete identity record for every runtime NPC", () => {
  const runtime = regionOnePeople.filter((person) => person.npcId);
  assert.equal(runtime.length, 15);
  assert.equal(new Set(runtime.map((person) => person.npcId)).size, 15);
  assert.ok(runtime.every((person) => person.givenName && person.familyName && person.background.length > 40));
  assert.deepEqual(validateFamilyGraph(regionOnePeople, regionOneFamilyLinks), []);
});

test("Lin's family tree resolves parents, grandmother, spouse and descendants by stable identity", () => {
  const lin = getNpcFamilyTree("lin-hao", regionOnePeople, regionOneFamilyLinks);
  assert.deepEqual(lin.parents.map((person) => person.personId).sort(), ["chen-xia", "lin-wei"]);
  assert.equal(lin.parents.find((person) => person.personId === "lin-wei")?.givenName, "Lin");
  const father = getNpcFamilyTree("lin-wei", regionOnePeople, regionOneFamilyLinks);
  assert.deepEqual(father.parents.map((person) => person.personId).sort(), ["lin-shun", "lin-zhen"]);
  assert.equal(father.spouses[0]?.personId, "chen-xia");
  assert.equal(father.children[0]?.personId, "lin-hao");
});

test("NPC age advances deterministically with the shared game calendar", () => {
  const lin = regionOnePeople.find((person) => person.personId === "lin-hao")!;
  assert.equal(getNpcBirthYear(lin), 87);\n  assert.equal(getNpcAgeAtGameMinute(lin, 0), 13);
  assert.equal(getNpcAgeAtGameMinute(lin, GAME_MINUTES_PER_YEAR - 1), 13);
  assert.equal(getNpcAgeAtGameMinute(lin, GAME_MINUTES_PER_YEAR), 14);
});

test("family validation rejects cycles, duplicate runtime IDs and underage spouses", () => {
  const people = [
    { personId: "a", npcId: "lin" as const, givenName: "A", familyName: "One", ageAtWorldStart: 14, gender: "unspecified" as const, occupation: "student", home: "village", faction: "willowbank", householdId: "a", status: "resident" as const, background: "A." },
    { personId: "b", npcId: "lin" as const, givenName: "B", familyName: "Two", ageAtWorldStart: 30, gender: "unspecified" as const, occupation: "adult", home: "village", faction: "willowbank", householdId: "b", status: "resident" as const, background: "B." },
  ];
  const links = [
    { id: "a-parent-b", kind: "parent-child" as const, parentId: "a", childId: "b", parentage: "biological" as const },
    { id: "b-parent-a", kind: "parent-child" as const, parentId: "b", childId: "a", parentage: "biological" as const },
    { id: "a-spouse-b", kind: "spouse" as const, personAId: "a", personBId: "b", sinceYear: 99 },
  ];
  const errors = validateFamilyGraph(people, links);
  assert.ok(errors.some((error) => error.includes("Duplicate runtime NPC identity")));
  assert.ok(errors.some((error) => error.includes("below adult age")));
  assert.ok(errors.some((error) => error.includes("cycles")));
});

test("authored Region 1 marriages begin only after both spouses reach adulthood", () => {
  const invalid = regionOneFamilyLinks.map((link) => link.id === "lin-wei-chen-xia-marriage" && link.kind === "spouse" ? { ...link, sinceYear: 79 } : link);
  const errors = validateFamilyGraph(regionOnePeople, invalid);
  assert.ok(errors.some((error) => error.includes("below adult age when the marriage began")));
});
