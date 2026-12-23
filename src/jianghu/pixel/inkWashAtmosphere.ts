
type InkWashContext = CanvasRenderingContext2D;
type RidgePoint = { x: number; y: number };

export type InkWashPalette = {
  skyTop: string;
  skyBottom: string;
  far: string;
  middle: string;
  near: string;
  night?: boolean;
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hexRgb(value: string): [number, number, number] {
  const normalized = value.replace("#", "");
  const expanded = normalized.length === 3
    ? normalized.split("").map((part) => part + part).join("")
    : normalized;
  const parsed = Number.parseInt(expanded.slice(0, 6), 16);
  if (!Number.isFinite(parsed)) return [128, 128, 128];
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

function mixColor(from: string, to: string, amount: number): string {
  const a = hexRgb(from);
  const b = hexRgb(to);
  const t = clamp(amount, 0, 1);
  return "rgb("
    + Math.round(a[0] + (b[0] - a[0]) * t) + ","
    + Math.round(a[1] + (b[1] - a[1]) * t) + ","
    + Math.round(a[2] + (b[2] - a[2]) * t) + ")";
}

function paintVerticalWash(
  context: InkWashContext,
  width: number,
  height: number,
  top: string,
  bottom: string,
): void {
  for (let y = 0; y < height; y += 1) {
    context.fillStyle = mixColor(top, bottom, y / Math.max(1, height - 1));
    context.fillRect(0, y, width, 1);
  }
}

function createRidge(
  width: number,
  base: number,
  height: number,
  random: () => number,
  roughness: number,
): RidgePoint[] {
  const phaseA = random() * Math.PI * 2;
  const phaseB = random() * Math.PI * 2;
  const points: RidgePoint[] = [];

  for (let x = -24; x <= width + 24; x += 20) {
    const broad = Math.sin(x / 74 + phaseA) * 0.28;
    const narrow = Math.sin(x / 31 + phaseB) * 0.14;
    const shoulder = Math.cos(x / 121 + phaseB * 0.7) * 0.12;
    const variation = (random() - 0.5) * roughness;
    const elevation = clamp(0.48 + broad + narrow + shoulder + variation, 0.06, 0.96);
    points.push({ x, y: base - elevation * height });
  }

  return points;
}

function traceFilledRidge(context: InkWashContext, points: RidgePoint[], width: number, height: number): void {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return;

  context.beginPath();
  context.moveTo(first.x, height);
  context.lineTo(first.x, first.y);

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    if (!current || !next) continue;
    const midX = (current.x + next.x) / 2;
    const midY = (current.y + next.y) / 2;
    context.quadraticCurveTo(current.x, current.y, midX, midY);
  }

  context.lineTo(last.x, last.y);
  context.lineTo(width, height);
  context.closePath();
  context.fill();
}

function traceRidgeEdge(context: InkWashContext, points: RidgePoint[]): void {
  const first = points[0];
  if (!first) return;

  context.beginPath();
  context.moveTo(first.x, first.y);
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    if (!current || !next) continue;
    const midX = (current.x + next.x) / 2;
    const midY = (current.y + next.y) / 2;
    context.quadraticCurveTo(current.x, current.y, midX, midY);
  }
  const last = points[points.length - 1];
  if (last) context.lineTo(last.x, last.y);
  context.stroke();
}

function paintInkMountain(
  context: InkWashContext,
  width: number,
  height: number,
  base: number,
  rise: number,
  color: string,
  random: () => number,
  options: { alpha: number; blur: number; roughness: number; contour: string },
): void {
  const ridge = createRidge(width, base, rise, random, options.roughness);
  context.save();
  context.globalAlpha = options.alpha;
  context.filter = options.blur > 0 ? "blur(" + options.blur + "px)" : "none";
  context.fillStyle = color;
  traceFilledRidge(context, ridge, width, height);

  context.filter = "none";
  context.globalAlpha = options.alpha * 0.35;
  context.strokeStyle = options.contour;
  context.lineWidth = 1.15;
  traceRidgeEdge(context, ridge);

  // Sparse dry-brush grain gives each slope a hand-painted edge instead of a
  // uniformly vector-clean silhouette.
  context.globalAlpha = options.alpha * 0.12;
  context.lineWidth = 0.75;
  for (let index = 0; index < 15; index += 1) {
    const x = random() * width;
    const y = base - random() * rise * 0.85;
    const length = 5 + random() * 20;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + length * 0.45, y + 1 + random() * 3, x + length, y + 2 + random() * 4);
    context.stroke();
  }
  context.restore();
}

function paintSoftDisc(
  context: InkWashContext,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  context.save();
  context.filter = "blur(11px)";
  context.globalAlpha = 0.42;
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius * 1.55, 0, Math.PI * 2);
  context.fill();

  context.filter = "blur(1.2px)";
  context.globalAlpha = 0.72;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function paintMistBands(
  context: InkWashContext,
  width: number,
  random: () => number,
  phase = 0,
): void {
  context.save();
  context.filter = "blur(9px)";
  context.fillStyle = "rgba(242,241,230,.72)";

  const bands = [
    { y: 118, alpha: 0.22, speed: 0.55 },
    { y: 156, alpha: 0.18, speed: -0.34 },
    { y: 194, alpha: 0.14, speed: 0.24 },
  ];

  for (const band of bands) {
    const drift = (phase * band.speed * 7) % (width + 100);
    context.globalAlpha = band.alpha;
    for (let section = 0; section < 5; section += 1) {
      const x = ((section * 128 + drift + width + 100) % (width + 100)) - 50;
      const y = band.y + (random() - 0.5) * 13;
      context.fillRect(x, y, 62 + random() * 58, 8 + random() * 8);
      context.fillRect(x + 20, y - 6, 28 + random() * 38, 5);
    }
  }

  context.restore();
}

export function paintInkWashAtmosphere(
  context: InkWashContext,
  width: number,
  height: number,
  palette: InkWashPalette,
  random: () => number,
): void {
  context.save();
  context.imageSmoothingEnabled = true;
  context.globalAlpha = 1;

  paintVerticalWash(context, width, height, palette.skyTop, palette.skyBottom);
  paintSoftDisc(
    context,
    width * 0.82,
    height * 0.18,
    palette.night ? 17 : 20,
    palette.night ? "#e5e7e9" : "#f1dfbd",
  );

  if (palette.night) {
    context.save();
    context.fillStyle = "rgba(238,235,219,.7)";
    context.globalAlpha = 0.5;
    for (let index = 0; index < 48; index += 1) {
      const x = random() * width;
      const y = random() * height * 0.43;
      context.fillRect(x, y, index % 5 === 0 ? 2 : 1, 1);
    }
    context.restore();
  }

  // Distant ranges are deliberately lighter and softer. The nearest ridge
  // carries the strongest ink value, preserving the traditional depth order.
  paintInkMountain(context, width, height, height * 0.66, height * 0.47, palette.far, random, {
    alpha: 0.7, blur: 4.5, roughness: 0.08, contour: "rgba(43,52,57,.16)",
  });
  paintInkMountain(context, width, height, height * 0.76, height * 0.39, palette.middle, random, {
    alpha: 0.78, blur: 2.2, roughness: 0.07, contour: "rgba(29,43,43,.23)",
  });
  paintInkMountain(context, width, height, height * 0.84, height * 0.27, palette.near, random, {
    alpha: 0.9, blur: 0.55, roughness: 0.055, contour: "rgba(20,39,33,.32)",
  });

  paintMistBands(context, width, random);
  context.restore();
}

export function paintPaperTexture(
  context: InkWashContext,
  width: number,
  height: number,
  random: () => number,
): void {
  context.save();
  context.globalAlpha = 0.035;
  context.fillStyle = "#f2eadb";
  context.fillRect(0, 0, width, height);

  context.globalAlpha = 0.12;
  for (let index = 0; index < 1450; index += 1) {
    const x = random() * width;
    const y = random() * height;
    context.fillStyle = index % 4 === 0 ? "rgba(62,53,44,.45)" : "rgba(255,249,233,.7)";
    context.fillRect(x, y, index % 9 === 0 ? 2 : 1, 1);
  }

  // Pale vertical fibers are almost invisible at native size, but prevent the
  // paper from reading as a flat digital gradient on wide screens.
  context.globalAlpha = 0.045;
  context.fillStyle = "#fff8e8";
  for (let index = 0; index < 34; index += 1) {
    const x = random() * width;
    const y = random() * height;
    context.fillRect(x, y, 1, 4 + random() * 16);
  }
  context.restore();
}

export function paintMovingInkMist(
  context: InkWashContext,
  width: number,
  phase: number,
): void {
  context.save();
  context.filter = "blur(8px)";
  context.fillStyle = "rgba(238,239,229,.78)";
  for (let band = 0; band < 4; band += 1) {
    const speed = band % 2 === 0 ? 1 : -0.65;
    const offset = ((phase * 9 * speed + band * 137) % (width + 150) + width + 150) % (width + 150);
    const x = offset - 75;
    context.globalAlpha = 0.11 + band * 0.025;
    context.fillRect(x, 126 + band * 22, 102, 10);
    context.fillRect(x + 22, 121 + band * 22, 48, 7);
  }
  context.restore();
}

export function paintSoftLanternGlow(
  context: InkWashContext,
  x: number,
  y: number,
  intensity: number,
): void {
  context.save();
  context.filter = "blur(10px)";
  context.globalAlpha = clamp(intensity, 0, 1) * 0.6;
  context.fillStyle = "#f5d28d";
  context.beginPath();
  context.arc(x, y, 15, 0, Math.PI * 2);
  context.fill();
  context.restore();
}
