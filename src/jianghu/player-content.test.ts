import assert from "node:assert/strict";
import test from "node:test";
import { npcCatalog } from "./engine";
import { regionOnePeople } from "./npc-society";
import { npcNarrativeRegistry } from "./narrative-registry";
import {
  CULTIVATION_REALMS,
  FACTIONS,
  HERB_CODEX,
  NPC_CODEX,
  PLAYER_CLASSES,
  PROFESSIONS,
  SECRET_QUEST_CHAINS,
  SECTS,
  WORLD_BACKGROUND_ART,
  evaluateUnlockRequirements,
  getAvailableClasses,
  getAvailableProfessions,
  getNextCultivationRealm,
  type PlayerContentProfile,
} from "./player-content";

const emptyProfile: PlayerContentProfile = {
  flags: [],
  completedQuests: [],
  npcTrust: {},
  skills: {},
  realmId: "third-rate-warrior",
  factionReputation: {},
  knownHerbs: [],
};

test("player codex IDs are unique and every major content category is populated", () => {
  for (const collection of [PLAYER_CLASSES, PROFESSIONS, SECTS, FACTIONS, CULTIVATION_REALMS, NPC_CODEX, HERB_CODEX, SECRET_QUEST_CHAINS, WORLD_BACKGROUND_ART]) {
    const ids = collection.map((entry) => entry.id);
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length);
  }
});


test("faction reputation ranks have matching deterministic thresholds", () => {
  for (const faction of FACTIONS) {
    assert.ok(faction.ranks.length > 0);
    assert.equal(faction.ranks.length, faction.rankThresholds.length);
    assert.equal(faction.rankThresholds[0], 0);
    for (let index = 1; index < faction.rankThresholds.length; index += 1) {
      assert.ok(faction.rankThresholds[index] > faction.rankThresholds[index - 1]);
    }
  }
});

test("starting content is available while advanced and hidden paths remain gated", () => {
  const classes = getAvailableClasses(emptyProfile);
  assert.ok(classes.some((entry) => entry.id === "sword-disciple"));
  assert.ok(classes.some((entry) => entry.id === "iron-body"));
  assert.ok(!classes.some((entry) => entry.id === "heavenly-doctor"));
  assert.ok(!classes.some((entry) => entry.id === "sword-saint"));
  const professions = getAvailableProfessions(emptyProfile);
  assert.ok(professions.some((entry) => entry.id === "herbalist"));
  assert.ok(!professions.some((entry) => entry.id === "heavenly-physician"));
});

test("Heavenly Doctor requires its full secret quest, trust, herb and oath conditions", () => {
  const definition = PLAYER_CLASSES.find((entry) => entry.id === "heavenly-doctor");
  assert.ok(definition);
  const ready: PlayerContentProfile = {
    ...emptyProfile,
    flags: ["refused-the-imperial-seal"],
    completedQuests: ["the-last-pulse"],
    npcTrust: { "shen-yue": 90 },
    knownHerbs: ["nine-leaf-soul-lotus"],
  };
  assert.equal(evaluateUnlockRequirements(definition.unlock, ready), true);
  assert.equal(evaluateUnlockRequirements(definition.unlock, { ...ready, flags: [] }), false);
});

test("Sword Saint requires Martial Saint realm, trust, quest and restraint oath", () => {
  const definition = PLAYER_CLASSES.find((entry) => entry.id === "sword-saint");
  assert.ok(definition);
  const ready: PlayerContentProfile = {
    ...emptyProfile,
    realmId: "martial-saint",
    flags: ["sheath-the-sword-at-dawn"],
    completedQuests: ["the-sword-without-a-name"],
    npcTrust: { "mu-qing": 90 },
  };
  assert.equal(evaluateUnlockRequirements(definition.unlock, ready), true);
  assert.equal(evaluateUnlockRequirements(definition.unlock, { ...ready, realmId: "great-grandmaster" }), false);
});

test("cultivation realms have a stable ascending progression and terminal realm", () => {
  for (let index = 1; index < CULTIVATION_REALMS.length; index += 1) {
    assert.ok(CULTIVATION_REALMS[index].order > CULTIVATION_REALMS[index - 1].order);
  }
  assert.equal(getNextCultivationRealm("third-rate-warrior")?.id, "second-rate-warrior");
  assert.equal(getNextCultivationRealm("heavenly-transcendent"), null);
  assert.equal(getNextCultivationRealm("unknown-realm"), null);
});

test("secret quest stages reference known NPCs and each chain grants a registered hidden class", () => {
  const npcIds = new Set(NPC_CODEX.map((npc) => npc.id));
  const classIds = new Set(PLAYER_CLASSES.map((definition) => definition.id));
  for (const chain of SECRET_QUEST_CHAINS) {
    assert.ok(npcIds.has(chain.giverNpcId));
    assert.ok(classIds.has(chain.hiddenRewardId));
    for (const stage of chain.stages) assert.ok(npcIds.has(stage.giverNpcId));
    assert.ok(chain.stages.length >= 3);
  }
});



test("the NPC Codex matches every runtime NPC and canonical person identity", () => {
  assert.equal(NPC_CODEX.length, 15);
  assert.deepEqual(
    [...NPC_CODEX.map((npc) => npc.id)].sort(),
    Object.keys(npcCatalog).sort(),
  );
  for (const npc of NPC_CODEX) {
    const person = regionOnePeople.find((entry) => entry.npcId === npc.id);
    assert.ok(person, `Missing person identity record for ${npc.id}`);
    if (!person) continue;
    assert.equal(`${person.givenName} ${person.familyName}`, npcNarrativeRegistry[npc.id].canonicalName);
    assert.equal(npc.name, npcNarrativeRegistry[npc.id].canonicalName);
  }
});

test("every codex NPC and secret quest giver is backed by a live persistent NPC record", () => {
  for (const npc of NPC_CODEX) {
    const liveNpc = npcCatalog[npc.id];
    assert.ok(liveNpc, `Missing live NPC record for ${npc.id}`);
    if (!liveNpc) continue;
    assert.ok(npc.secrets.length > 0);
    assert.ok(npc.questHooks.length > 0);
    assert.ok(npc.relationships.length > 0);
    assert.ok(npc.tradeInventory.length > 0);
    assert.ok(npc.knownTopics.length > 0);
  }
  for (const chain of SECRET_QUEST_CHAINS) {
    assert.ok(npcCatalog[chain.giverNpcId]);
    for (const stage of chain.stages) assert.ok(npcCatalog[stage.giverNpcId]);
  }
});

test("herb entries include discovery, ecological and usage information", () => {
  for (const herb of HERB_CODEX) {
    assert.ok(herb.habitats.length > 0);
    assert.ok(herb.seasons.length > 0);
    assert.ok(herb.properties.length > 0);
    assert.ok(herb.uses.length > 0);
    assert.ok(herb.cautions.length > 0);
    assert.ok(herb.lore.length > 0);
  }
});

test("world background art slots use the agreed WebP asset convention", () => {
  for (const background of WORLD_BACKGROUND_ART) {
    assert.ok(background.asset.startsWith("/assets/scenes/"));
    assert.ok(background.asset.endsWith(".webp"));
  }
});
