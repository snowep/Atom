export type PixelArchitectureKind = "sect-pavilion" | "red-gate" | "stone-bridge" | "lantern-post" | "sakura-tree" | "banner" | "weapon-rack" | "herb-shelf";

type PaintContext = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect" | "imageSmoothingEnabled" | "save" | "restore" | "translate" | "scale">;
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
    for (let i = 0; i < xs.length - 1; i += 2) px(c, color, Math.ceil(xs[i]), y, Math.max(1, Math.floor(xs[i + 1] - xs[i]) + 1));
  }
}

function roof(c: PaintContext, half: number, top: number, tier = 0) {
  const width = half * 2;
  for (let row = 0; row < 7; row += 1) {
    px(c, row % 3 === 0 ? "#253039" : "#35444d", -half - row, top + row, width + row * 2, 2);
    for (let x = -half - row + 3; x < half + row; x += 6) px(c, "#738087", x, top + row, 2, 1);
  }
  px(c, "#c5a66f", -half - 2, top - 1, width + 4, 1);
  polygon(c, "#202a31", [[-half - 8, top + 4], [-half - 3, top + 1], [-half + 2, top + 5], [-half - 2, top + 8]]);
  polygon(c, "#202a31", [[half + 8, top + 4], [half + 3, top + 1], [half - 2, top + 5], [half + 2, top + 8]]);
  if (tier > 0) px(c, "#d3b77e", 0, top - 4, 2, 4);
}

function pavilion(c: PaintContext) {
  px(c, "#6b392d", -27, -50, 54, 39);
  px(c, "#a35c43", -23, -49, 5, 36);
  px(c, "#a35c43", 18, -49, 5, 36);
  px(c, "#dbc9a4", -21, -44, 42, 2);
  for (let x = -17; x < 18; x += 11) {
    px(c, "#201c20", x, -40, 7, 16);
    px(c, "#dfa95f", x + 1, -38, 5, 11);
    px(c, "#3c2824", x + 3, -38, 1, 11);
  }
  roof(c, 37, -58, 1);
  px(c, "#7b4434", -18, -78, 36, 24);
  px(c, "#c9b693", -15, -72, 30, 15);
  for (let x = -11; x < 12; x += 11) {
    px(c, "#29242a", x, -69, 6, 12);
    px(c, "#edc06f", x + 1, -68, 4, 8);
  }
  roof(c, 26, -84, 2);
  roof(c, 12, -103, 3);
  px(c, "#d4b879", -1, -110, 3, 8);
  px(c, "#e7d5a5", -3, -113, 7, 3);
  px(c, "#c9a36b", -35, -13, 70, 3);
  px(c, "#4d565a", -34, -10, 68, 4);
}

function gate(c: PaintContext) {
  px(c, "#7f382e", -31, -52, 8, 52);
  px(c, "#bd6a4d", -29, -50, 2, 48);
  px(c, "#7f382e", 23, -52, 8, 52);
  px(c, "#bd6a4d", 25, -50, 2, 48);
  px(c, "#5c5145", -36, -4, 18, 4);
  px(c, "#5c5145", 18, -4, 18, 4);
  px(c, "#7f382e", -34, -57, 68, 6);
  roof(c, 43, -70, 1);
  px(c, "#201b1d", -10, -51, 20, 22);
  px(c, "#c4a36b", -9, -49, 18, 2);
  px(c, "#ac4439", -8, -47, 16, 16);
  px(c, "#e0bd7c", -2, -43, 4, 8);
  px(c, "#24232a", -1, -42, 2, 6);
  px(c, "#d6bd8b", -5, -56, 10, 2);
}

function bridge(c: PaintContext) {
  polygon(c, "#6e6559", [[-38, -5], [-29, -17], [29, -17], [38, -5], [33, 0], [-33, 0]]);
  px(c, "#a38b6a", -34, -22, 68, 3);
  for (let x = -30; x <= 30; x += 10) px(c, "#d1ba91", x, -29, 3, 8);
  for (let x = -32; x <= 32; x += 4) px(c, x % 8 === 0 ? "#b69d78" : "#776b5c", x, -15, 3, 2);
  polygon(c, "#454b4d", [[-27, -4], [-19, -10], [-11, -4]]);
  polygon(c, "#454b4d", [[-7, -4], [1, -10], [9, -4]]);
  polygon(c, "#454b4d", [[13, -4], [21, -10], [29, -4]]);
}

function lantern(c: PaintContext) {
  px(c, "#514e4a", -3, -48, 6, 47);
  px(c, "#87745a", -8, -3, 16, 3);
  px(c, "#b6a17d", -5, -6, 10, 3);
  px(c, "#523b31", -11, -54, 22, 4);
  px(c, "#34292a", -8, -63, 16, 10);
  px(c, "#f1c978", -5, -61, 10, 7);
  px(c, "#fff0b6", -2, -60, 4, 5);
  roof(c, 12, -69, 1);
  px(c, "#c59f62", -1, -78, 2, 8);
  px(c, "#b88f5a", -2, -80, 4, 2);
}

function sakura(c: PaintContext) {
  px(c, "#4b342b", -3, -45, 6, 45);
  polygon(c, "#594034", [[-2, -25], [-21, -51], [-17, -55], [2, -39], [18, -67], [22, -62], [5, -31]]);
  const clusters: Array<[number, number, number]> = [[-20, -52, 13], [-7, -68, 15], [10, -59, 18], [24, -44, 11], [-4, -43, 12]];
  for (const [x, y, size] of clusters) {
    polygon(c, "#a95775", [[x - size, y], [x - size + 4, y - 8], [x, y - 12], [x + size, y - 4], [x + size - 2, y + 5], [x, y + 9]]);
    px(c, "#e7a5b4", x - 4, y - 4, 9, 6);
    px(c, "#f2d2d0", x - 2, y - 6, 4, 2);
    px(c, "#c6758d", x + 5, y + 2, 5, 3);
  }
  for (let i = 0; i < 8; i += 1) px(c, "#f1c4cd", -28 + i * 8, -18 + (i % 3) * 3, 2, 1);
}

function banner(c: PaintContext) {
  px(c, "#4d433b", -1, -70, 3, 70);
  px(c, "#c5a66f", -4, -72, 9, 3);
  polygon(c, "#e6ddc9", [[2, -65], [26, -65], [24, -30], [13, -21], [3, -30]]);
  polygon(c, "#6c7777", [[6, -60], [22, -60], [20, -34], [13, -28], [7, -34]]);
  px(c, "#2b3234", 9, -55, 8, 3);
  px(c, "#2b3234", 12, -58, 2, 14);
  px(c, "#2b3234", 8, -51, 10, 2);
  px(c, "#c2a46f", 12, -27, 3, 3);
  px(c, "#4b4037", -4, -2, 10, 2);
}

function rack(c: PaintContext, herbs: boolean) {
  px(c, "#624632", -23, -45, 4, 45);
  px(c, "#624632", 19, -45, 4, 45);
  for (let y = -35; y < -4; y += 13) {
    px(c, "#9b7651", -24, y, 48, 3);
    for (let x = -18; x <= 16; x += 11) {
      if (herbs) {
        px(c, "#6d8f5a", x, y - 7, 5, 7);
        px(c, "#c5a36b", x + 1, y - 8, 3, 2);
      } else {
        px(c, "#403332", x, y - 12, 3, 12);
        px(c, "#b4c0bd", x + 1, y - 12, 1, 9);
        px(c, "#c6a56c", x - 1, y - 2, 5, 2);
      }
    }
  }
  px(c, "#43342b", -27, -2, 54, 3);
}

export function paintPixelArchitecture(context: PaintContext, kind: PixelArchitectureKind, x: number, baseY: number, scale = 1): void {
  context.save();
  context.imageSmoothingEnabled = false;
  context.translate(Math.round(x), Math.round(baseY));
  context.scale(scale, scale);
  switch (kind) {
    case "sect-pavilion": pavilion(context); break;
    case "red-gate": gate(context); break;
    case "stone-bridge": bridge(context); break;
    case "lantern-post": lantern(context); break;
    case "sakura-tree": sakura(context); break;
    case "banner": banner(context); break;
    case "weapon-rack": rack(context, false); break;
    case "herb-shelf": rack(context, true); break;
  }
  context.restore();
}