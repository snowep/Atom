import assert from "node:assert/strict";
import test from "node:test";
import { paintLoadingScene, LOADING_SCENE_HEIGHT, LOADING_SCENE_WIDTH } from "./loadingScene";

type DrawCall = { color: string; x: number; y: number; width: number; height: number };

class RecordingContext {
  fillStyle = "#000";
  globalAlpha = 1;
  imageSmoothingEnabled = true;
  filter = "none";
  readonly rects: DrawCall[] = [];
  readonly clears: Array<[number, number, number, number]> = [];
  saves = 0;
  restores = 0;

  private stateStack: Array<{ imageSmoothingEnabled: boolean; globalAlpha: number; filter: string }> = [];
  save(): void { this.saves += 1; this.stateStack.push({ imageSmoothingEnabled: this.imageSmoothingEnabled, globalAlpha: this.globalAlpha, filter: this.filter }); }
  restore(): void { this.restores += 1; const state = this.stateStack.pop(); if (state) { this.imageSmoothingEnabled = state.imageSmoothingEnabled; this.globalAlpha = state.globalAlpha; this.filter = state.filter; } }
  translate(_x: number, _y: number): void {}
  scale(_x: number, _y: number): void {}
  beginPath(): void {}
  moveTo(_x: number, _y: number): void {}
  lineTo(_x: number, _y: number): void {}
  quadraticCurveTo(_cx: number, _cy: number, _x: number, _y: number): void {}
  closePath(): void {}
  arc(_x: number, _y: number, _radius: number): void {}
  fill(): void {}
  stroke(): void {}
  clearRect(x: number, y: number, width: number, height: number): void {
    this.clears.push([x, y, width, height]);
  }
  fillRect(x: number, y: number, width: number, height: number): void {
    this.rects.push({ color: String(this.fillStyle), x, y, width, height });
  }
}

function context(): RecordingContext {
  return new RecordingContext();
}

test("loading artwork paints a layered ink-wash landscape with smooth edges", () => {
  const canvas = context();
  paintLoadingScene(canvas as unknown as CanvasRenderingContext2D, 0);

  assert.ok(canvas.rects.length > 1_000, "the scene should contain detailed pixel layers");
  assert.ok(new Set(canvas.rects.map((rect) => rect.color)).size >= 10, "the scene should use a layered palette");
  assert.equal(canvas.imageSmoothingEnabled, true);
  assert.deepEqual(canvas.clears, [[0, 0, LOADING_SCENE_WIDTH, LOADING_SCENE_HEIGHT]]);
  assert.ok(canvas.saves > 1, "the artwork should compose reusable scene layers");
  assert.equal(canvas.saves, canvas.restores, "Canvas state must be balanced");
});

test("loading artwork is deterministic for a fixed animation phase", () => {
  const first = context();
  const second = context();
  paintLoadingScene(first as unknown as CanvasRenderingContext2D, 2.5);
  paintLoadingScene(second as unknown as CanvasRenderingContext2D, 2.5);
  assert.deepEqual(first.rects, second.rects);
});

test("mist and lantern details change with animation phase", () => {
  const still = context();
  const moving = context();
  paintLoadingScene(still as unknown as CanvasRenderingContext2D, 0);
  paintLoadingScene(moving as unknown as CanvasRenderingContext2D, 1.25);
  assert.notDeepEqual(still.rects, moving.rects);
});
