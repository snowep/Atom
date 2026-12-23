import assert from "node:assert/strict";
import type { Place } from "@/jianghu/engine";
import test from "node:test";
import { defaultCharacterParts } from "@/jianghu/character-assets";
import { paintPixelCharacter, type PixelCharacterPose } from "./pixelCharacterAssets";
import { paintJianghuWorldMap, PIXEL_MAP_HEIGHT, PIXEL_MAP_WIDTH } from "./pixelMapAssets";
import { paintPixelItem, type PixelItemKind } from "./pixelItemAssets";
import { paintPixelArchitecture, type PixelArchitectureKind } from "./pixelEnvironmentAssets";
import { paintJianghuBrandMark, PIXEL_BRAND_SIZE } from "./pixelBrandAssets";
import { paintDetailedLandscape, LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH } from "./pixelLandscapeAssets";

type Rect = { color: string; x: number; y: number; width: number; height: number };

class RecordingContext {
  fillStyle = "#000000";
  imageSmoothingEnabled = true;
  globalAlpha = 1;
  filter = "none";
  strokeStyle: string | CanvasGradient | CanvasPattern = "#000000";
  lineWidth = 1;
  pathCommands: string[] = [];
  pathFills = 0;
  pathStrokes = 0;
  readonly rects: Rect[] = [];
  readonly clears: Array<[number, number, number, number]> = [];
  readonly scales: Array<[number, number]> = [];
  readonly translations: Array<[number, number]> = [];

  fillRect(x: number, y: number, width: number, height: number) {
    this.rects.push({ color: String(this.fillStyle), x, y, width, height });
  }
  clearRect(x: number, y: number, width: number, height: number) {
    this.clears.push([x, y, width, height]);
  }
  private stateStack: Array<{ imageSmoothingEnabled: boolean; globalAlpha: number; filter: string }> = [];
  save() { this.stateStack.push({ imageSmoothingEnabled: this.imageSmoothingEnabled, globalAlpha: this.globalAlpha, filter: this.filter }); }
  restore() { const state = this.stateStack.pop(); if (state) { this.imageSmoothingEnabled = state.imageSmoothingEnabled; this.globalAlpha = state.globalAlpha; this.filter = state.filter; } }
  beginPath() { this.pathCommands.push("begin"); }
  moveTo(x: number, y: number) { this.pathCommands.push(`move:${x},${y}`); }
  lineTo(x: number, y: number) { this.pathCommands.push(`line:${x},${y}`); }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) { this.pathCommands.push(`quad:${cx},${cy}:${x},${y}`); }
  closePath() { this.pathCommands.push("close"); }
  arc(x: number, y: number, radius: number) { this.pathCommands.push(`arc:${x},${y},${radius}`); }
  fill() { this.pathFills += 1; }
  stroke() { this.pathStrokes += 1; }
  translate(x: number, y: number) { this.translations.push([x, y]); }
  scale(x: number, y: number) { this.scales.push([x, y]); }
}

function recordingContext() {
  return new RecordingContext();
}

const itemKinds = [
  "herb", "spiritGrass", "ore", "wood", "healingPill", "qiPill",
  "sword", "jade", "scroll", "coin",
] satisfies readonly PixelItemKind[];

const architectureKinds = [
  "sect-pavilion", "red-gate", "stone-bridge", "lantern-post",
  "sakura-tree", "banner", "weapon-rack", "herb-shelf",
] satisfies readonly PixelArchitectureKind[];

test("modular character painter draws detailed, crisp and deterministic poses", () => {
  const first = recordingContext();
  const second = recordingContext();
  const options = { parts: defaultCharacterParts(), pose: "walking" as PixelCharacterPose, includeBackdrop: true };
  paintPixelCharacter(first as unknown as CanvasRenderingContext2D, options);
  paintPixelCharacter(second as unknown as CanvasRenderingContext2D, options);
  assert.ok(first.rects.length > 300, "character should contain detailed pixel clusters");
  assert.ok(new Set(first.rects.map((rect) => rect.color)).size >= 10);
  assert.deepEqual(first.rects, second.rects);
  assert.equal(first.imageSmoothingEnabled, false);
});

test("character part selection changes only the generated artwork, not the painter contract", () => {
  const defaultContext = recordingContext();
  const alternateContext = recordingContext();
  const alternate = { ...defaultCharacterParts(), hair: "hair-long", outfit: "outfit-charcoal", outerwear: "outerwear-cloak", expression: "expression-smirk" };
  paintPixelCharacter(defaultContext as unknown as CanvasRenderingContext2D, { parts: defaultCharacterParts() });
  paintPixelCharacter(alternateContext as unknown as CanvasRenderingContext2D, { parts: alternate });
  assert.notDeepEqual(defaultContext.rects, alternateContext.rects);
  assert.ok(alternateContext.rects.length > 300);
});

test("all six character poses are accepted and produce visible artwork", () => {
  const poses: PixelCharacterPose[] = ["standing", "walking", "combat", "attack", "meditating", "sitting"];
  for (const pose of poses) {
    const context = recordingContext();
    paintPixelCharacter(context as unknown as CanvasRenderingContext2D, { pose, includeBackdrop: false });
    assert.ok(context.rects.length > 150, pose + " should render a complete character");
  }
});

test("all ten regions receive complete ink-wash landscapes with layered foreground assets", () => {
  const places = [
    "village", "forest", "valley", "sect", "shrine", "market",
    "river-town", "mountain-pass", "abandoned-mine", "hidden-grove",
  ] satisfies readonly Place[];
  for (const place of places) {
    const context = recordingContext();
    paintDetailedLandscape(context as unknown as CanvasRenderingContext2D, place);
    assert.deepEqual(context.clears[0], [0, 0, LANDSCAPE_WIDTH, LANDSCAPE_HEIGHT]);
    assert.ok(context.rects.length > 1800, place + " should include layered scenery and foreground details");
    assert.ok(context.pathFills >= 4, place + " should include smooth layered mountain silhouettes");
    assert.ok(context.pathStrokes >= 3, place + " should include ink contour and dry-brush strokes");
    assert.equal(context.imageSmoothingEnabled, true);
  }
});

test("world atlas paints parchment, topography, routes and all ten region markers", () => {
  const context = recordingContext();
  paintJianghuWorldMap(context as unknown as CanvasRenderingContext2D, "sect");
  assert.deepEqual(context.clears[0], [0, 0, PIXEL_MAP_WIDTH, PIXEL_MAP_HEIGHT]);
  assert.ok(context.rects.length > 2500);
  assert.ok(context.rects.some((rect) => rect.color === "#d8ceb7"));
  assert.ok(context.rects.some((rect) => rect.color === "#678d91"));
  assert.equal(context.imageSmoothingEnabled, false);
});

test("every inventory and equipment icon is a multicolor pixel sprite", () => {
  for (const kind of itemKinds) {
    const context = recordingContext();
    paintPixelItem(context as unknown as CanvasRenderingContext2D, kind);
    assert.ok(context.rects.length >= 12, kind + " should draw a complete icon");
    assert.ok(new Set(context.rects.map((rect) => rect.color)).size >= 4, kind + " should have shading");
    assert.equal(context.imageSmoothingEnabled, false);
    assert.deepEqual(context.clears[0], [0, 0, 32, 32]);
  }
});

test("all reusable environment pieces render with a stable pixel scale", () => {
  for (const kind of architectureKinds) {
    const context = recordingContext();
    paintPixelArchitecture(context as unknown as CanvasRenderingContext2D, kind, 80, 110, 0.5);
    assert.ok(context.rects.length >= 20, kind + " should contain multiple architectural details");
    assert.deepEqual(context.scales, [[0.5, 0.5]]);
    assert.deepEqual(context.translations, [[80, 110]]);
    // The painter disables smoothing only within its saved Canvas state.
    assert.equal(context.imageSmoothingEnabled, true);
  }
});

test("Jianghu brand mark is a deterministic self-contained pixel emblem", () => {
  const first = recordingContext();
  const second = recordingContext();
  paintJianghuBrandMark(first as unknown as CanvasRenderingContext2D);
  paintJianghuBrandMark(second as unknown as CanvasRenderingContext2D);
  assert.deepEqual(first.rects, second.rects);
  assert.ok(first.rects.length > 50);
  assert.deepEqual(first.clears[0], [0, 0, PIXEL_BRAND_SIZE, PIXEL_BRAND_SIZE]);
});
