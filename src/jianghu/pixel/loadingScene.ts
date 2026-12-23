import { paintDetailedLandscape, LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH } from "./pixelLandscapeAssets";
import { paintMovingInkMist, paintSoftLanternGlow } from "./inkWashAtmosphere";

export const LOADING_SCENE_WIDTH = LANDSCAPE_WIDTH;
export const LOADING_SCENE_HEIGHT = LANDSCAPE_HEIGHT;

export function paintLoadingScene(context: CanvasRenderingContext2D, phase = 0): void {
  context.imageSmoothingEnabled = true;
  paintDetailedLandscape(context, "sect");

  // Mist moves as soft overlapping washes; the lantern keeps crisp painted details.
  paintMovingInkMist(context, LANDSCAPE_WIDTH, phase);
  const lanternIntensity = 0.64 + Math.sin(phase * 1.7) * 0.13;
  paintSoftLanternGlow(context, 344, 190, lanternIntensity);
  context.save();
  context.globalAlpha = lanternIntensity;
  context.fillStyle = "#f5d28d";
  context.fillRect(342, 187, 5, 7);
  context.fillStyle = "#d68f58";
  context.fillRect(340, 185, 9, 2);
  context.fillRect(343, 194, 3, 3);
  context.globalAlpha = 1;
  context.restore();
}
