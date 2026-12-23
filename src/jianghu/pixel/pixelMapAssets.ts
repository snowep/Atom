import type { Place } from "@/jianghu/engine";

export const PIXEL_MAP_WIDTH = 480;
export const PIXEL_MAP_HEIGHT = 270;

export const PIXEL_MAP_POSITIONS: Record<Place, { x: number; y: number }> = {
  village: { x: 48, y: 47 }, forest: { x: 21, y: 66 }, valley: { x: 49, y: 84 },
  sect: { x: 63, y: 17 }, shrine: { x: 85, y: 38 }, market: { x: 67, y: 59 },
  "river-town": { x: 88, y: 81 }, "mountain-pass": { x: 88, y: 12 },
  "abandoned-mine": { x: 25, y: 19 }, "hidden-grove": { x: 8, y: 43 },
};

type PaintContext = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect" | "clearRect" | "imageSmoothingEnabled">;
type Point = readonly [number, number];

const px = (c: PaintContext, color: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

function polygon(c: PaintContext, color: string, points: readonly Point[]) {
  const minY = Math.floor(Math.min(...points.map((point) => point[1])));
  const maxY = Math.ceil(Math.max(...points.map((point) => point[1])));
  for (let y = minY; y <= maxY; y += 1) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i += 1) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) px(c, color, Math.ceil(xs[i]), y, Math.max(1, Math.floor(xs[i + 1] - xs[i]) + 1));
  }
}

function line(c: PaintContext, color: string, from: Point, to: Point, thickness = 1) {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  for (let i = 0; i <= steps; i += 1) {
    const t = steps === 0 ? 0 : i / steps;
    px(c, color, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, thickness, thickness);
  }
}

function mountain(c: PaintContext, x: number, base: number, height: number, width: number, tone: number) {
  const colors = ["#8e978f", "#798b88", "#667b7d", "#536b70", "#42585f"];
  const face = colors[Math.min(4, tone)];
  polygon(c, "#56676a", [[x - width, base], [x - width * 0.48, base - height * 0.68], [x - width * 0.12, base - height], [x + width * 0.18, base - height * 0.77], [x + width, base]]);
  polygon(c, face, [[x - width * 0.48, base - height * 0.68], [x - width * 0.12, base - height], [x + width * 0.18, base - height * 0.77], [x + width * 0.5, base]]);
  polygon(c, "#d9d6c6", [[x - width * 0.12, base - height], [x + width * 0.18, base - height * 0.77], [x + width * 0.02, base - height * 0.78], [x - width * 0.1, base - height * 0.6]]);
  line(c, "rgba(34,47,48,.34)", [x + width * 0.2, base - height * 0.65], [x + width * 0.72, base - 4], 2);
}

function pine(c: PaintContext, x: number, y: number, scale = 1) {
  px(c, "#574637", x - scale, y, 2 * scale, 8 * scale);
  for (let layer = 0; layer < 4; layer += 1) {
    const half = (3 + layer * 2) * scale;
    const top = y - (12 - layer * 3) * scale;
    for (let row = 0; row < 5; row += 1) {
      const span = half * (row + 1) / 5;
      px(c, layer % 2 ? "#38594b" : "#2d4b40", x - span, top + row * scale, span * 2, 2 * scale);
    }
  }
  px(c, "#9b9c83", x - 2 * scale, y - 10 * scale, 2 * scale, scale);
}

function marker(c: PaintContext, x: number, y: number, active: boolean) {
  px(c, "rgba(34,39,38,.24)", x - 5, y + 5, 12, 3);
  px(c, "#2a3030", x - 3, y - 4, 7, 9);
  px(c, active ? "#a63d35" : "#6d4939", x - 2, y - 3, 5, 6);
  px(c, "#dfc58f", x - 1, y - 2, 3, 3);
  px(c, "#f3e5c5", x, y - 1, 1, 1);
  if (active) {
    px(c, "#8d3732", x - 7, y - 8, 15, 1);
    px(c, "#8d3732", x - 7, y + 7, 15, 1);
    px(c, "#8d3732", x - 7, y - 8, 1, 16);
    px(c, "#8d3732", x + 7, y - 8, 1, 16);
  }
}

function drawMapLandmarks(c: PaintContext) {
  mountain(c, 75, 106, 66, 50, 0);
  mountain(c, 164, 89, 78, 57, 1);
  mountain(c, 270, 96, 87, 62, 2);
  mountain(c, 420, 92, 72, 55, 1);
  mountain(c, 352, 148, 46, 50, 0);
  for (let i = 0; i < 13; i += 1) pine(c, 28 + i * 7, 180 + (i % 3) * 3, 0.8);
  for (let i = 0; i < 10; i += 1) pine(c, 344 + i * 10, 212 + (i % 2) * 4, 0.7);
  for (let i = 0; i < 8; i += 1) pine(c, 90 + i * 11, 228 - (i % 3) * 5, 0.65);
  const river: Point[] = [[4, 221], [61, 205], [118, 213], [161, 194], [212, 199], [256, 177], [304, 187], [354, 164], [414, 173], [478, 149]];
  for (let i = 0; i < river.length - 1; i += 1) {
    line(c, "#678d91", river[i], river[i + 1], 5);
    line(c, "#c2c3ae", [river[i][0], river[i][1] - 2], [river[i + 1][0], river[i + 1][1] - 2], 1);
  }
  line(c, "#7a9a98", [140, 270], [161, 239], 3);
  line(c, "#7a9a98", [161, 239], [202, 226], 3);
  for (let i = 0; i < 30; i += 1) {
    const x = (i * 43 + 17) % 470;
    const y = 150 + ((i * 31) % 110);
    px(c, "#e1d7bc", x, y, 2 + (i % 3), 1);
  }
  for (let y = 115; y < 252; y += 18) {
    for (let x = 6 + (y % 27); x < 474; x += 41) {
      px(c, "rgba(91,92,79,.24)", x, y, 9 + (x % 5), 1);
      px(c, "rgba(91,92,79,.24)", x + 5, y + 2, 7, 1);
    }
  }
  line(c, "#9e8768", [302, 46], [285, 84], 2);
  line(c, "#9e8768", [285, 84], [321, 125], 2);
  line(c, "#9e8768", [321, 125], [354, 159], 2);
  line(c, "#a38b6a", [213, 161], [242, 181], 2);
  line(c, "#a38b6a", [242, 181], [325, 158], 2);
  line(c, "#a38b6a", [325, 158], [421, 218], 2);
}

export function paintJianghuWorldMap(context: PaintContext, currentPlace?: Place): void {
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, PIXEL_MAP_WIDTH, PIXEL_MAP_HEIGHT);
  px(context, "#c7bda6", 0, 0, PIXEL_MAP_WIDTH, PIXEL_MAP_HEIGHT);
  px(context, "#d8ceb7", 4, 4, PIXEL_MAP_WIDTH - 8, PIXEL_MAP_HEIGHT - 8);
  px(context, "#4c4640", 0, 0, PIXEL_MAP_WIDTH, 4);
  px(context, "#4c4640", 0, PIXEL_MAP_HEIGHT - 4, PIXEL_MAP_WIDTH, 4);
  px(context, "#4c4640", 0, 0, 4, PIXEL_MAP_HEIGHT);
  px(context, "#4c4640", PIXEL_MAP_WIDTH - 4, 0, 4, PIXEL_MAP_HEIGHT);
  for (let i = 0; i < 1900; i += 1) {
    const x = (i * 73 + (i % 11) * 17) % PIXEL_MAP_WIDTH;
    const y = (i * 47 + (i % 7) * 13) % PIXEL_MAP_HEIGHT;
    px(context, i % 3 === 0 ? "rgba(65,58,47,.08)" : "rgba(255,249,230,.12)", x, y, 1 + (i % 2), 1);
  }
  drawMapLandmarks(context);
  const pathSets: Point[][] = [
    [[100, 127], [146, 129], [184, 144], [225, 159], [288, 159], [321, 125]],
    [[100, 127], [76, 155], [100, 180], [161, 194]],
    [[302, 46], [337, 72], [376, 102], [408, 133]],
    [[321, 125], [374, 155], [421, 218], [448, 239]],
  ];
  for (const path of pathSets) {
    for (let i = 0; i < path.length - 1; i += 1) line(context, "#785e48", path[i], path[i + 1], 1);
  }
  for (const [place, point] of Object.entries(PIXEL_MAP_POSITIONS) as Array<[Place, { x: number; y: number }]>) {
    marker(context, Math.round((point.x / 100) * PIXEL_MAP_WIDTH), Math.round((point.y / 100) * PIXEL_MAP_HEIGHT), place === currentPlace);
  }
}