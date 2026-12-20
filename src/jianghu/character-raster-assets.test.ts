import assert from "node:assert/strict";
import test from "node:test";
import { defaultCharacterParts } from "./character-assets";
import {
  CHARACTER_RASTER_ASSET_MANIFEST,
  CHARACTER_RASTER_LAYER_ORDER,
  CHARACTER_RASTER_PACK,
  CHARACTER_RASTER_REQUIRED_SLOTS,
  resolveCharacterRasterLayers,
  type CharacterRasterAssetManifest,
} from "./character-raster-assets";

function completeManifest(): CharacterRasterAssetManifest {
  return {
    build: { "build-trained": {} },
    face: { "face-angular": {} },
    eyes: { "eyes-sharp": {} },
    hair: { "hair-topknot": {} },
    outfit: { "outfit-ivory": {} },
  };
}

test("raster pack uses a fixed transparent 640 by 800 WebP canvas", () => {
  assert.equal(CHARACTER_RASTER_PACK.width, 640);
  assert.equal(CHARACTER_RASTER_PACK.height, 800);
  assert.equal(CHARACTER_RASTER_PACK.format, "webp");
  assert.deepEqual(CHARACTER_RASTER_REQUIRED_SLOTS, ["build", "face", "eyes", "hair", "outfit"]);
});

test("unregistered artwork does not produce broken image requests", () => {
  assert.deepEqual(resolveCharacterRasterLayers(defaultCharacterParts()), []);
  assert.deepEqual(CHARACTER_RASTER_ASSET_MANIFEST, {});
});

test("a complete base character resolves in back-to-front order", () => {
  const layers = resolveCharacterRasterLayers(defaultCharacterParts(), "standing", completeManifest());
  assert.deepEqual(layers.map((layer) => layer.slot), [
    "build", "outfit", "face", "eyes", "hair",
  ]);
  assert.equal(
    layers.find((layer) => layer.slot === "hair")?.src,
    "/assets/characters/murim-ink-v1/hair/hair-topknot.webp",
  );
});

test("optional wearable layers are included only when registered and compatible", () => {
  const manifest = completeManifest();
  manifest.outerwear = {
    "outerwear-mantle": {
      compatibleBuilds: ["build-trained"],
      compatiblePoses: ["standing"],
      requires: { outfit: ["outfit-ivory"] },
    },
  };
  manifest.weapon = { "weapon-straight-sword": { compatiblePoses: ["standing", "combat"] } };

  const standing = resolveCharacterRasterLayers(defaultCharacterParts(), "standing", manifest);
  assert.ok(standing.some((layer) => layer.slot === "outerwear"));
  assert.ok(standing.some((layer) => layer.slot === "weapon"));

  const combat = resolveCharacterRasterLayers(defaultCharacterParts(), "combat", manifest);
  assert.ok(!combat.some((layer) => layer.slot === "outerwear"));
  assert.ok(combat.some((layer) => layer.slot === "weapon"));
});

test("incompatible required base art prevents a partial composition", () => {
  const manifest = completeManifest();
  manifest.hair = { "hair-topknot": { compatiblePoses: ["combat"] } };

  assert.deepEqual(resolveCharacterRasterLayers(defaultCharacterParts(), "standing", manifest), []);
});

test("changing one selected part changes only its resolved layer path", () => {
  const manifest = completeManifest();
  manifest.hair = { "hair-topknot": {}, "hair-long": {} };

  const before = resolveCharacterRasterLayers(defaultCharacterParts(), "standing", manifest);
  const after = resolveCharacterRasterLayers(
    { ...defaultCharacterParts(), hair: "hair-long" },
    "standing",
    manifest,
  );

  assert.equal(
    after.find((layer) => layer.slot === "hair")?.src,
    "/assets/characters/murim-ink-v1/hair/hair-long.webp",
  );
  assert.deepEqual(
    after.filter((layer) => layer.slot !== "hair").map((layer) => layer.src),
    before.filter((layer) => layer.slot !== "hair").map((layer) => layer.src),
  );
  assert.deepEqual(after.map((layer) => layer.order), [...CHARACTER_RASTER_LAYER_ORDER]
    .filter((slot) => after.some((layer) => layer.slot === slot))
    .map((slot) => CHARACTER_RASTER_LAYER_ORDER.indexOf(slot)));
});
