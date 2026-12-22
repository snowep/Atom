import assert from "node:assert/strict";
import test from "node:test";
import {
  paintPixelCreature,
  paintPixelProp,
  type PixelCreatureKind,
  type PixelPropKind,
} from "./pixelEntityAssets";

type DrawCall = { color: string; x: number; y: number; width: number; height: number };

class RecordingCanvasContext {
  fillStyle = "#000000";
  imageSmoothingEnabled = true;
  readonly rects: DrawCall[] = [];
  readonly scales: Array<[number, number]> = [];

  save(): void {}
  restore(): void {}
  translate(_x: number, _y: number): void {}
  scale(x: number, y: number): void {
    this.scales.push([x, y]);
  }
  fillRect(x: number, y: number, width: number, height: number): void {
    this.rects.push({ color: String(this.fillStyle), x, y, width, height });
  }
}

function recordingContext(): RecordingCanvasContext {
  return new RecordingCanvasContext();
}

const creatures = [
  "iron-tusk-boar",
  "shadow-wolf",
  "cave-bat",
  "jade-crane",
  "mountain-deer",
  "wild-hare",
  "mountain-pheasant",
] satisfies readonly PixelCreatureKind[];

const props = [
  "herb-patch",
  "training-dummy",
  "ore-vein",
  "stone-lantern",
  "market-crates",
  "spirit-lotus",
  "medicine-basket",
  "weapon-rack",
  "campfire",
] satisfies readonly PixelPropKind[];

test("every creature sprite paints multiple pixel colors without smoothing", () => {
  for (const kind of creatures) {
    const context = recordingContext();
    paintPixelCreature(context as unknown as CanvasRenderingContext2D, kind, 40, 90);
    assert.ok(context.rects.length >= 8, kind + " should render a recognizable multi-part sprite");
    assert.ok(new Set(context.rects.map((rect) => rect.color)).size >= 3, kind + " should use layered colors");
    assert.equal(context.imageSmoothingEnabled, false, kind + " must preserve hard pixel edges");
    assert.deepEqual(context.scales, [[1, 1]]);
  }
});

test("every world prop paints multiple pixel colors without smoothing", () => {
  for (const kind of props) {
    const context = recordingContext();
    paintPixelProp(context as unknown as CanvasRenderingContext2D, kind, 72, 100);
    assert.ok(context.rects.length >= 6, kind + " should render multiple component pixels");
    assert.ok(new Set(context.rects.map((rect) => rect.color)).size >= 3, kind + " should use layered colors");
    assert.equal(context.imageSmoothingEnabled, false, kind + " must preserve hard pixel edges");
    assert.deepEqual(context.scales, [[1, 1]]);
  }
});

test("pixel entity painters honor caller scaling", () => {
  const creatureContext = recordingContext();
  const propContext = recordingContext();
  paintPixelCreature(creatureContext as unknown as CanvasRenderingContext2D, "mountain-deer", 10, 30, 1.5);
  paintPixelProp(propContext as unknown as CanvasRenderingContext2D, "campfire", 10, 30, 0.75);
  assert.deepEqual(creatureContext.scales, [[1.5, 1.5]]);
  assert.deepEqual(propContext.scales, [[0.75, 0.75]]);
});
