import type { Place } from "@/jianghu/engine";

export const PIXEL_MAP_WIDTH = 480;
export const PIXEL_MAP_HEIGHT = 270;

/** Approximate regional positions for a Northern Song Henan/central plains schematic. */
export const PIXEL_MAP_POSITIONS: Record<Place, { x: number; y: number }> = {
  village: { x: 66, y: 43 },          // Kaifeng
  forest: { x: 56, y: 51 },            // Zhongmu
  valley: { x: 42, y: 56 },            // Zhengzhou
  sect: { x: 29, y: 72 },              // Shaolin / Dengfeng
  shrine: { x: 13, y: 52 },             // Longmen / Luoyang
  market: { x: 83, y: 13 },             // Damingfu
  "river-town": { x: 82, y: 66 },       // Chenliu
  "mountain-pass": { x: 33, y: 83 },    // Songshan
  "abandoned-mine": { x: 24, y: 56 },   // Gongyi
  "hidden-grove": { x: 86, y: 89 },     // Yingtianfu / Shangqiu
};

type PaintContext = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect" | "clearRect" | "imageSmoothingEnabled">;
type Point = readonly [number, number];

const px = (c: PaintContext, color: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

function line(c: PaintContext, color: string, from: Point, to: Point, thickness = 1) {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  for (let i = 0; i <= steps; i += 1) {
    const t = steps === 0 ? 0 : i / steps;
    px(c, color, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, thickness, thickness);
  }
}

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

function drawMountains(c: PaintContext) {
  const peaks: Array<[number, number, number, number]> = [
    [82, 224, 46, 34], [116, 222, 61, 45], [150, 226, 52, 35],
    [180, 235, 36, 28], [213, 232, 42, 32],
  ];
  for (const [x, base, height, width] of peaks) {
    polygon(c, "#87918a", [[x - width, base], [x - 8, base - height], [x + 5, base - height * .72], [x + width, base]]);
    line(c, "#c6c1ad", [x - 8, base - height], [x + 5, base - height * .72], 2);
    line(c, "rgba(55,65,60,.3)", [x + 5, base - height * .72], [x + width - 2, base - 2], 1);
  }
}

function drawRivers(c: PaintContext) {
  // Yellow River runs north of Kaifeng; the Bian River crosses the capital's transport basin.
  const yellow: Point[] = [[0, 47], [52, 39], [104, 42], [160, 31], [220, 35], [275, 24], [338, 30], [402, 20], [479, 24]];
  for (let i = 0; i < yellow.length - 1; i += 1) line(c, "#678d91", yellow[i], yellow[i + 1], 5);
  line(c, "#c4c7b5", [0, 45], [479, 22], 1);
  const bian: Point[] = [[20, 119], [85, 111], [145, 117], [205, 106], [263, 110], [320, 101], [384, 107], [460, 94]];
  for (let i = 0; i < bian.length - 1; i += 1) line(c, "#779b99", bian[i], bian[i + 1], 3);
  const tributaries: Point[][] = [
    [[264, 110], [282, 130], [312, 144], [338, 158]],
    [[205, 106], [188, 126], [168, 145], [148, 165]],
    [[321, 101], [343, 83], [370, 74]],
  ];
  for (const river of tributaries) for (let i = 0; i < river.length - 1; i += 1) line(c, "#789895", river[i], river[i + 1], 2);
}

function drawRoads(c: PaintContext) {
  const roads: Point[][] = [
    [[317, 116], [270, 139], [205, 151], [150, 155], [100, 137]], // Kaifeng to Zhengzhou/Luoyang corridor
    [[317, 116], [355, 146], [393, 177]],                         // Kaifeng to Chenliu/Yingtian
    [[317, 116], [367, 76], [397, 36]],                            // Kaifeng to Daming
    [[205, 151], [169, 182], [139, 213]],                          // Zhengzhou to Dengfeng/Songshan
    [[139, 213], [112, 179], [100, 137]],                          // Songshan to Luoyang corridor
  ];
  for (const road of roads) for (let i = 0; i < road.length - 1; i += 1) line(c, "#9a8061", road[i], road[i + 1], 1);
}

function drawMarker(c: PaintContext, x: number, y: number, active: boolean) {
  px(c, "rgba(35,39,36,.24)", x - 4, y + 5, 10, 3);
  px(c, "#3b3731", x - 3, y - 4, 7, 9);
  px(c, active ? "#9f3d34" : "#73543d", x - 2, y - 3, 5, 6);
  px(c, "#e7d7b4", x - 1, y - 2, 3, 3);
  if (active) {
    px(c, "#9f3d34", x - 7, y - 8, 15, 1);
    px(c, "#9f3d34", x - 7, y + 7, 15, 1);
    px(c, "#9f3d34", x - 7, y - 8, 1, 16);
    px(c, "#9f3d34", x + 7, y - 8, 1, 16);
  }
}

function drawKaifengEnclosures(c: PaintContext) {
  // Concentric schematic only: outer city, inner city and northern Imperial City.
  const walls = [
    { x: 284, y: 92, w: 82, h: 58, color: "#80684f" },
    { x: 296, y: 101, w: 58, h: 40, color: "#9a7b59" },
    { x: 311, y: 103, w: 28, h: 18, color: "#9f5142" },
  ];
  for (const wall of walls) {
    line(c, wall.color, [wall.x, wall.y], [wall.x + wall.w, wall.y], 2);
    line(c, wall.color, [wall.x + wall.w, wall.y], [wall.x + wall.w, wall.y + wall.h], 2);
    line(c, wall.color, [wall.x + wall.w, wall.y + wall.h], [wall.x, wall.y + wall.h], 2);
    line(c, wall.color, [wall.x, wall.y + wall.h], [wall.x, wall.y], 2);
  }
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
  for (let i = 0; i < 1500; i += 1) {
    const x = (i * 73 + (i % 11) * 17) % PIXEL_MAP_WIDTH;
    const y = (i * 47 + (i % 7) * 13) % PIXEL_MAP_HEIGHT;
    px(context, i % 3 === 0 ? "rgba(65,58,47,.08)" : "rgba(255,249,230,.12)", x, y, 1 + (i % 2), 1);
  }
  drawRivers(context);
  drawMountains(context);
  drawRoads(context);
  drawKaifengEnclosures(context);
  for (const [place, point] of Object.entries(PIXEL_MAP_POSITIONS) as Array<[Place, { x: number; y: number }]>) {
    drawMarker(context, Math.round((point.x / 100) * PIXEL_MAP_WIDTH), Math.round((point.y / 100) * PIXEL_MAP_HEIGHT), place === currentPlace);
  }
}
