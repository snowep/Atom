import { paintDetailedLandscape, LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH } from "./pixelLandscapeAssets";

export const LOADING_SCENE_WIDTH = LANDSCAPE_WIDTH;
export const LOADING_SCENE_HEIGHT = LANDSCAPE_HEIGHT;

export function paintLoadingScene(context: CanvasRenderingContext2D, phase = 0): void {
  context.imageSmoothingEnabled = false;
  paintDetailedLandscape(context, "sect");

  // Slow mist drift and lantern shimmer add motion without changing the authored scene.
  context.save();
  const offset = Math.round((phase * 7) % 540);
  for (let band = 0; band < 5; band += 1) {
    const x = ((band * 113 + offset) % 540) - 54;
    context.globalAlpha = 0.2 - band * 0.025;
    context.fillStyle = "#e4e3d6";
    context.fillRect(x, 123 + band * 19, 88, 3);
    context.fillRect(x + 17, 119 + band * 19, 43, 2);
  }
  context.globalAlpha = 0.64 + Math.sin(phase * 1.7) * 0.13;
  context.fillStyle = "#f5d28d";
  context.fillRect(342, 187, 5, 7);
  context.fillStyle = "#d68f58";
  context.fillRect(340, 185, 9, 2);
  context.fillRect(343, 194, 3, 3);
  context.globalAlpha = 1;
  context.restore();
}
