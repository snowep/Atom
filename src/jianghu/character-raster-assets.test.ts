import assert from "node:assert/strict";
import test from "node:test";
import { defaultCharacterParts } from "./character-assets";
import {
  CHARACTER_RASTER_PACK,
  CHARACTER_RASTER_LAYER_ORDER,
  resolveCharacterRasterLayers,
} from "./character-raster-assets";

test("raster pack uses a fixed transparent 640 by 800 canvas", () => {
  assert.equal(CHARACTER_RASTER_PACK.width, 640);
  assert.equal(CHARACTER_RASTER_PACK.height, 800);
  assert.equal(CHARACTER_RASTER_PACK.format, "webp");
});

test("raster layers resolve selected stable part IDs in back-to-front order", () => {
  const parts = defaultCharacterParts();
  const layers = resolveCharacterRasterLayers(parts);
  assert.deepEqual(layers.map((layer) => layer.slot), [...CHARACTER_RASTER_LAYER_ORDER]);
  assert.equal(layers[0]?.src, "/assets/characters/murim-ink-v1/backdrop/backdrop-mist.webp");
  assert.equal(layers.at(-1)?.src, "/assets/characters/murim-ink-v1/expression/expression-composed.webp");
  assert.ok(layers.every((layer, index) => layer.order === index && layer.opacity === 1));
});

test("changing one part changes only that raster layer path", () => {
  const before = resolveCharacterRasterLayers(defaultCharacterParts());
  const parts = { ...defaultCharacterParts(), hair: "hair-long" };
  const after = resolveCharacterRasterLayers(parts);
  assert.equal(after.find((layer) => layer.slot === "hair")?.src,
    "/assets/characters/murim-ink-v1/hair/hair-long.webp");
  assert.deepEqual(
    after.filter((layer) => layer.slot !== "hair").map((layer) => layer.src),
    before.filter((layer) => layer.slot !== "hair").map((layer) => layer.src),
  );
});
