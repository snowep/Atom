import assert from "node:assert/strict";
import test from "node:test";
import { createCharacter, fresh, restore } from "./engine";
import { playerContentProfileFromSave } from "./player-content-profile";
import { getAvailableClasses, getAvailableProfessions, type PlayerContentProfile } from "./player-content";

const attributes = {
  strength: 1,
  agility: 1,
  constitution: 1,
  perception: 1,
  spirit: 1,
  charisma: 1,
};

test("character creation persists class, multiple professions, sect and faction", () => {
  const result = createCharacter({
    name: "Profile Wanderer",
    origin: "sect-disciple",
    martialPath: "balanced-sword",
    attributes,
    classId: "sword-disciple",
    professionIds: ["herbalist", "blacksmith"],
    sectId: "azure-mountain",
    factionId: "justice-alliance",
  });
  assert.equal(result.ok, true);
  assert.equal(result.save.classId, "sword-disciple");
  assert.deepEqual(result.save.professionIds, ["herbalist", "blacksmith"]);
  assert.equal(result.save.professionProgress.blacksmith, 1);
  assert.equal(result.save.sectId, "azure-mountain");
  assert.equal(result.save.sectRank, "Outer Disciple");
  assert.equal(result.save.factionId, "justice-alliance");
  assert.equal(result.save.cultivationRealmId, "third-rate-warrior");
  assert.equal(result.save.cultivationStage, 1);
});

test("hidden classes and gated professions cannot be selected as starting options", () => {
  const result = createCharacter({
    name: "Invalid Start",
    origin: "wandering-orphan",
    martialPath: "balanced-sword",
    attributes,
    classId: "shadow-walker",
  });
  assert.equal(result.ok, false);
});

test("sect membership is not granted without the correct background and explicit choice", () => {
  const result = createCharacter({
    name: "Uninvited Disciple",
    origin: "village-born",
    martialPath: "balanced-sword",
    attributes,
    sectId: "azure-mountain",
  });
  assert.equal(result.ok, false);
  const independent = createCharacter({
    name: "Free Wanderer",
    origin: "village-born",
    martialPath: "balanced-sword",
    attributes,
    sectId: null,
  });
  assert.equal(independent.ok, true);
  assert.equal(independent.save.sectId, null);
});

test("version 14 saves migrate safely into the version 19 player progression and living-world shape", () => {
  const legacy = { ...fresh("Legacy Save"), version: 14 } as unknown as Record<string, unknown>;
  delete legacy.classId;
  delete legacy.professionIds;
  delete legacy.professionProgress;
  delete legacy.sectId;
  delete legacy.sectRank;
  delete legacy.factionId;
  delete legacy.factionReputation;
  delete legacy.cultivationRealmId;
  delete legacy.cultivationStage;
  delete legacy.knownHerbs;
  const restored = restore(JSON.stringify(legacy));
  assert.ok(restored);
  assert.equal(restored.version, 19);
  assert.equal(restored.classId, "sword-disciple");
  assert.deepEqual(restored.professionIds, ["herbalist"]);
  assert.equal(restored.sectId, null);
  assert.equal(restored.factionId, "independent");
  assert.equal(restored.cultivationRealmId, "third-rate-warrior");
  assert.deepEqual(restored.knownHerbs, []);
});

test("player content unlock profile reads persisted player facts", () => {
  const save = fresh("Unlock Profile");
  save.flags.push("refused-the-imperial-seal", "sheath-the-sword-at-dawn");
  save.completed.push("the-last-pulse", "the-sword-without-a-name");
  save.npcStates.herbalist.trust = 96;
  save.npcStates["shen-yue"].trust = 92;
  save.npcStates["mu-qing"].trust = 80;
  save.skills.herbalism.level = 5;
  save.skills.swordsmanship.level = 8;
  save.factionReputation["justice-alliance"] = 55;
  save.knownHerbs.push("nine-leaf-soul-lotus");
  save.cultivationRealmId = "martial-saint";
  const profile: PlayerContentProfile = playerContentProfileFromSave(save);
  assert.equal(profile.npcTrust.herbalist, 96);
  assert.equal(profile.npcTrust["shen-yue"], 92);
  assert.equal(profile.npcTrust["mu-qing"], 80);
  assert.equal(profile.skills.herbalism, 5);
  assert.equal(profile.realmId, "martial-saint");
  assert.ok(profile.knownHerbs.includes("nine-leaf-soul-lotus"));
  assert.ok(getAvailableClasses(profile).some((item) => item.id === "sword-saint") === false);
  const readyProfile: PlayerContentProfile = {
    ...profile,
    npcTrust: { ...profile.npcTrust, "mu-qing": 95 },
    flags: [...profile.flags, "sheath-the-sword-at-dawn"],
  };
  assert.ok(getAvailableClasses(readyProfile).some((item) => item.id === "sword-saint"));
  assert.ok(getAvailableProfessions(profile).some((item) => item.id === "herbalist"));
});


test("character creation rejects blank and overlong names", () => {
  for (const name of ["   ", "A".repeat(25)]) {
    const result = createCharacter({ name, origin: "wandering-orphan", martialPath: "balanced-sword", attributes });
    assert.equal(result.ok, false);
    assert.match(result.message, /character name between 1 and 24/i);
  }
});

test("character creation requires exactly six integer attribute points within each 0–3 bound", () => {
  const invalid = [
    { ...attributes, strength: 4, agility: 2 },
    { ...attributes, strength: -1, agility: 3, constitution: 2, perception: 2 },
    { ...attributes, strength: 1.5, agility: 1.5, constitution: 1, perception: 1, spirit: 1, charisma: 0 },
    { ...attributes, strength: 0, agility: 0, constitution: 0, perception: 0, spirit: 0, charisma: 0 },
    { ...attributes, strength: 3, agility: 3, constitution: 1 },
  ];
  for (const allocation of invalid) {
    const result = createCharacter({ name: "Invalid Attributes", origin: "wandering-orphan", martialPath: "balanced-sword", attributes: allocation });
    assert.equal(result.ok, false);
    assert.match(result.message, /exactly 6 attribute points/i);
  }
});

test("character creation rejects locked, duplicate, and unknown starting professions", () => {
  for (const professionIds of [
    ["herbalist", "herbalist"],
    ["herbalist", "physician"],
    ["herbalist", "not-a-profession"],
  ] as unknown as string[][]) {
    const result = createCharacter({
      name: "Invalid Profession",
      origin: "wandering-orphan",
      martialPath: "balanced-sword",
      attributes,
      professionIds: professionIds as never,
    });
    assert.equal(result.ok, false);
  }
});

test("character creation rejects unknown origins, martial paths, sects, and factions", () => {
  const base = { name: "Invalid Catalog Choice", attributes };
  const cases = [
    { ...base, origin: "not-an-origin" as never, martialPath: "balanced-sword" as const },
    { ...base, origin: "wandering-orphan" as const, martialPath: "not-a-path" as never },
    { ...base, origin: "sect-disciple" as const, martialPath: "balanced-sword" as const, sectId: "not-a-sect" },
    { ...base, origin: "wandering-orphan" as const, martialPath: "balanced-sword" as const, factionId: "not-a-faction" },
  ];
  for (const input of cases) assert.equal(createCharacter(input).ok, false);
});
