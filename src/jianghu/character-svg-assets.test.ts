import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { defaultCharacterParts } from "./character-assets";
import {
  CHARACTER_SVG_LAYER_ORDER,
  resolveCharacterSvgLayers,
} from "./character-svg-assets";

test("default character resolves a complete ordered SVG composition", () => {
  const layers = resolveCharacterSvgLayers(defaultCharacterParts());
  const expectedOrder = CHARACTER_SVG_LAYER_ORDER.filter((slot) => defaultCharacterParts()[slot] !== "headwear-none");
  assert.deepEqual(layers.map((layer) => layer.slot), expectedOrder);
  assert.equal(layers.length, 11);
  for (const layer of layers) {
    const filePath = join(process.cwd(), "public", layer.src.replace(/^\//, ""));
    assert.ok(existsSync(filePath), `Missing SVG layer: ${layer.src}`);
    const svg = readFileSync(filePath, "utf8");
    assert.match(svg, /<svg[^>]*viewBox="0 0 640 800"/);
    assert.match(svg, /<\/svg>\s*$/);
  }
});

test("three expression choices resolve to independent SVG files", () => {
  const defaults = defaultCharacterParts();
  const resolveExpression = (expression: string) =>
    resolveCharacterSvgLayers({ ...defaults, expression })
      .find((layer) => layer.slot === "expression")?.src;
  const composed = resolveExpression("expression-composed");
  const determined = resolveExpression("expression-determined");
  const smirk = resolveExpression("expression-smirk");
  assert.ok(composed && determined && smirk);
  assert.equal(new Set([composed, determined, smirk]).size, 3);
});

test("disabled optional slots do not create broken image requests", () => {
  const defaults = defaultCharacterParts();
  const layers = resolveCharacterSvgLayers({
    ...defaults,
    outerwear: "outerwear-none",
    headwear: "headwear-none",
    accessory: "accessory-none",
  });
  assert.ok(!layers.some((layer) => layer.assetId.endsWith("-none")));
});
