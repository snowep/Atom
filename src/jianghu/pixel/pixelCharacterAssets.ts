import { characterPartCatalog, defaultCharacterParts, type CharacterParts } from "@/jianghu/character-assets";

export const PIXEL_CHARACTER_WIDTH = 96;
export const PIXEL_CHARACTER_HEIGHT = 144;

export type PixelCharacterPose = "standing" | "walking" | "combat" | "attack" | "meditating" | "sitting";
export type PixelCharacterOptions = {
  parts?: Partial<CharacterParts>;
  pose?: PixelCharacterPose;
  frame?: number;
  includeBackdrop?: boolean;
};

type PaintContext = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect" | "clearRect" | "imageSmoothingEnabled" | "globalAlpha">;
type Point = readonly [number, number];

const px = (c: PaintContext, color: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

function polygon(c: PaintContext, color: string, points: readonly Point[]) {
  const minY = Math.floor(Math.min(...points.map((point) => point[1])));
  const maxY = Math.ceil(Math.max(...points.map((point) => point[1])));
  for (let y = minY; y <= maxY; y += 1) {
    const intersections: number[] = [];
    for (let i = 0; i < points.length; i += 1) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        intersections.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    intersections.sort((a, b) => a - b);
    for (let i = 0; i + 1 < intersections.length; i += 2) {
      px(c, color, Math.ceil(intersections[i]), y, Math.max(1, Math.floor(intersections[i + 1] - intersections[i]) + 1));
    }
  }
}

function ellipse(c: PaintContext, color: string, cx: number, cy: number, rx: number, ry: number) {
  for (let y = -ry; y <= ry; y += 1) {
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    px(c, color, cx - span, cy + y, span * 2 + 1);
  }
}

function line(c: PaintContext, color: string, x1: number, y1: number, x2: number, y2: number, thickness = 1) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= steps; i += 1) {
    const t = steps === 0 ? 0 : i / steps;
    px(c, color, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, thickness, thickness);
  }
}

function colorFor(id: string | undefined, fallback: string, accent = false): string {
  const asset = id ? characterPartCatalog[id] : undefined;
  return asset ? (accent ? asset.accent : asset.color) : fallback;
}

function isNone(id: string | undefined): boolean {
  return !id || id.endsWith("-none");
}

function paintBackdrop(c: PaintContext, backdropId: string) {
  const base = backdropId === "backdrop-bamboo" ? "#263d34" : backdropId === "backdrop-ink" ? "#34383d" : "#344650";
  const ridge = backdropId === "backdrop-ink" ? "#596064" : "#526d78";
  ellipse(c, "#d9d2b8", 48, 38, 29, 29);
  ellipse(c, "#a9b6b0", 48, 38, 24, 24);
  polygon(c, base, [[0, 87], [15, 66], [24, 73], [40, 50], [51, 69], [67, 48], [82, 73], [96, 59], [96, 110], [0, 110]]);
  polygon(c, ridge, [[0, 99], [13, 81], [22, 88], [39, 69], [53, 91], [69, 67], [84, 86], [96, 76], [96, 116], [0, 116]]);
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 37 + 11) % 96;
    const y = 71 + ((i * 19) % 39);
    px(c, "rgba(220,226,216,.34)", x, y, 5 + (i % 4), 1);
  }
  for (let i = 0; i < 7; i += 1) {
    const x = i * 15 - 2;
    px(c, backdropId === "backdrop-bamboo" ? "#68836b" : "#7b8582", x, 92 + (i % 3) * 4, 2, 18);
    px(c, "#8ea18c", x - 3, 96 + (i % 2) * 3, 7, 1);
  }
  px(c, "#c3b38f", 0, 117, 96, 1);
  px(c, "rgba(16,20,24,.24)", 0, 118, 96, 26);
}

function paintSword(c: PaintContext, weaponId: string, pose: PixelCharacterPose) {
  const blade = colorFor(weaponId, "#c5d1d2");
  const hilt = colorFor(weaponId, "#b18a58", true);
  if (weaponId === "weapon-spear") {
    line(c, "#6b4936", 13, 102, 74, 16, 2);
    line(c, blade, 73, 17, 81, 6, 2);
    polygon(c, "#e2ded0", [[77, 5], [85, 0], [82, 10]]);
    return;
  }
  if (weaponId === "weapon-sheathed") {
    line(c, "#312a2b", 18, 94, 72, 21, 5);
    line(c, hilt, 16, 97, 23, 89, 3);
    return;
  }
  const attack = pose === "attack" || pose === "combat";
  if (attack) {
    line(c, "#322a2a", 60, 92, 81, 70, 3);
    line(c, blade, 64, 88, 91, 56, 2);
    line(c, "#f2ead8", 67, 84, 90, 57, 1);
  } else {
    line(c, "#302a2c", 67, 65, 87, 24, 4);
    line(c, blade, 69, 61, 88, 20, 2);
    line(c, "#f0eee2", 71, 58, 89, 21, 1);
    line(c, hilt, 64, 65, 73, 70, 3);
    px(c, "#282126", 84, 17, 7, 3);
  }
}

function paintHairBack(c: PaintContext, hairId: string, hair: string, shade: string, frame: number) {
  const sway = frame % 2;
  if (hairId === "hair-long") {
    polygon(c, shade, [[29, 25], [22, 42], [18, 77], [10, 103], [16, 112], [27, 87], [32, 57]]);
    polygon(c, hair, [[36, 20], [30, 42], [31, 80], [23, 111], [31, 121], [40, 88], [42, 49]]);
    polygon(c, shade, [[62, 24], [70, 40], [76, 78], [88, 103], [82, 113], [69, 91], [62, 56]]);
    polygon(c, hair, [[58, 21], [66, 43], [65, 83], [76, 115], [66, 121], [57, 89], [53, 50]]);
  } else if (hairId === "hair-braid") {
    polygon(c, hair, [[62, 24], [72, 42], [74, 69], [82, 94], [77, 110], [70, 89], [66, 58]]);
    for (let y = 53; y < 104; y += 7) px(c, shade, 74 + Math.floor((y - 53) / 14), y + sway, 4, 2);
  } else {
    polygon(c, shade, [[28, 26], [22, 47], [24, 75], [17, 98], [24, 105], [36, 76], [36, 43]]);
    polygon(c, hair, [[62, 25], [70, 45], [68, 76], [77, 101], [69, 108], [58, 76], [57, 43]]);
    ellipse(c, hair, 49, 15, 9, 8);
    ellipse(c, shade, 49, 12, 5, 4);
  }
}

function paintFace(c: PaintContext, parts: Partial<CharacterParts>, skin: string, eye: string, eyeLight: string) {
  ellipse(c, "#171719", 48, 37, 15, 18);
  ellipse(c, skin, 48, 38, 13, 16);
  polygon(c, colorFor(parts.face, "#c99d7e", true), [[36, 38], [40, 49], [48, 56], [57, 49], [60, 38], [57, 50], [48, 59], [39, 50]]);
  const tired = parts.eyes === "eyes-tired";
  const determined = parts.expression === "expression-determined";
  const surprised = parts.expression === "expression-surprised";
  px(c, "#34262a", 38, 34, 8, 2);
  px(c, "#34262a", 51, 34, 8, 2);
  line(c, determined ? "#21191d" : "#3b2c2d", 38, 34, 45, determined ? 32 : 34, 2);
  line(c, determined ? "#21191d" : "#3b2c2d", 51, determined ? 32 : 34, 58, 34, 2);
  px(c, eyeLight, 39, 37 + (tired ? 1 : 0), 7, tired ? 2 : 3);
  px(c, eyeLight, 51, 37 + (tired ? 1 : 0), 7, tired ? 2 : 3);
  px(c, eye, 42, 37 + (tired ? 1 : 0), 3, 3);
  px(c, eye, 54, 37 + (tired ? 1 : 0), 3, 3);
  px(c, "#f0d5b7", 42, 37, 1, 1);
  px(c, "#f0d5b7", 54, 37, 1, 1);
  px(c, "#8b5e50", 48, 42, 2, 5);
  if (surprised) {
    ellipse(c, "#4c2828", 48, 51, 3, 3);
    px(c, "#eac0a3", 47, 49, 2, 1);
  } else if (parts.expression === "expression-smirk") {
    line(c, "#794b43", 46, 52, 53, 50, 2);
    px(c, "#e7bd9e", 48, 52, 3, 1);
  } else {
    line(c, "#794b43", 45, 52, 51, 52, 1);
    if (determined) px(c, "#8c4f4b", 44, 51, 2, 1);
  }
}

function paintHairFront(c: PaintContext, hairId: string, hair: string, shade: string) {
  ellipse(c, hair, 48, 25, 16, 10);
  polygon(c, hair, [[32, 26], [34, 14], [42, 11], [50, 13], [60, 11], [66, 21], [62, 34], [57, 29], [54, 22], [47, 32], [43, 22], [38, 34]]);
  polygon(c, shade, [[35, 21], [40, 13], [48, 15], [43, 27], [38, 32]]);
  polygon(c, hair, [[45, 25], [53, 17], [61, 20], [56, 33], [51, 38], [50, 28]]);
  if (hairId === "hair-topknot") {
    ellipse(c, hair, 48, 10, 8, 7);
    ellipse(c, shade, 47, 7, 4, 3);
    px(c, "#c1a06e", 51, 7, 2, 1);
  } else if (hairId === "hair-braid") {
    px(c, "#b98c57", 61, 25, 4, 2);
    line(c, hair, 64, 28, 66, 52, 2);
  } else {
    polygon(c, hair, [[32, 28], [28, 47], [33, 75], [38, 80], [36, 48]]);
    polygon(c, hair, [[61, 28], [67, 49], [64, 78], [59, 82], [59, 49]]);
  }
  for (let i = 0; i < 5; i += 1) px(c, shade, 38 + i * 5, 17 + (i % 2) * 2, 3, 1);
}

function paintRobe(c: PaintContext, parts: Partial<CharacterParts>, pose: PixelCharacterPose, frame: number) {
  const outfit = colorFor(parts.outfit, "#e4ddce");
  const outfitShade = colorFor(parts.outfit, "#8e8170", true);
  const outer = isNone(parts.outerwear) ? null : colorFor(parts.outerwear, "#6c5145");
  const outerAccent = isNone(parts.outerwear) ? null : colorFor(parts.outerwear, "#c3a47b", true);
  const belt = colorFor(parts.belt, "#9b754e");
  const beltAccent = colorFor(parts.belt, "#e0c28b", true);
  const broad = parts.build === "build-broad";
  const narrow = parts.build === "build-slim";
  const shoulder = broad ? 27 : narrow ? 35 : 31;
  const sway = pose === "walking" ? frame % 3 - 1 : 0;
  const low = pose === "meditating" || pose === "sitting";

  polygon(c, "#171719", [[shoulder + 4, 61], [96 - shoulder + 4, 61], [84, 119], [67, 132], [29, 132], [12, 119]]);
  polygon(c, outfitShade, [[shoulder + 5, 64], [96 - shoulder - 4, 64], [78, 119], [65, 130], [31, 130], [18, 117]]);
  polygon(c, outfit, [[shoulder + 8, 62], [96 - shoulder - 8, 62], [69, 125], [51, 134], [27, 126], [20, 116]]);
  polygon(c, outfitShade, [[46, 68], [54, 67], [61 + sway, 125], [51, 135], [42, 126]]);
  polygon(c, outfit, [[38, 68], [47, 67], [51, 132], [42, 126], [31, 118]]);
  polygon(c, outfit, [[57, 68], [64, 69], [72, 119], [60, 130], [52, 124]]);
  polygon(c, "#171719", [[42, 66], [52, 66], [53, 120], [47, 132], [39, 120]]);
  polygon(c, "#c2b9a7", [[47, 68], [51, 68], [52, 119], [48, 127], [46, 119]]);
  for (let y = 78; y < 119; y += 9) {
    px(c, outfitShade, 25 + (y % 3), y, 4, 1);
    px(c, "#f5eee0", 63 - (y % 4), y + 3, 6, 1);
  }
  // Wide sleeves and cuff embroidery.
  polygon(c, outfitShade, [[shoulder + 2, 65], [shoulder - 8, 69], [12, 91], [18, 105], [35, 94], [43, 77]]);
  polygon(c, outfit, [[shoulder + 4, 64], [shoulder - 4, 69], [17, 91], [22, 101], [36, 90], [45, 73]]);
  polygon(c, outfitShade, [[96 - shoulder - 2, 65], [96 - shoulder + 9, 69], [84, 91], [79, 105], [62, 94], [56, 77]]);
  polygon(c, outfit, [[96 - shoulder - 3, 64], [96 - shoulder + 4, 69], [80, 91], [75, 101], [61, 89], [55, 73]]);
  line(c, outfitAccent(outfitShade), 19, 100, 32, 90, 1);
  line(c, outfitAccent(outfitShade), 77, 100, 64, 90, 1);

  // Inner collar, belt and hanging sash.
  polygon(c, outfitShade, [[39, 60], [47, 67], [44, 80], [34, 69]]);
  polygon(c, "#ede5d6", [[57, 60], [49, 68], [54, 80], [64, 68]]);
  polygon(c, outfit, [[43, 62], [50, 69], [47, 76], [39, 66]]);
  px(c, belt, 28, 82, 41, 5);
  px(c, beltAccent, 31, 83, 34, 1);
  px(c, "#2c2525", 46, 81, 8, 8);
  px(c, "#d6c39b", 48, 82, 4, 5);
  polygon(c, belt, [[55, 85], [61, 86], [59, 114], [55, 121], [53, 113]]);
  line(c, beltAccent, 57, 90, 56, 114, 1);

  if (outer && outerAccent) {
    polygon(c, outer, [[shoulder + 2, 62], [shoulder - 3, 68], [10, 120], [21, 133], [40, 96], [47, 72]]);
    polygon(c, outer, [[96 - shoulder - 2, 62], [96 - shoulder + 5, 68], [88, 120], [77, 132], [58, 96], [51, 72]]);
    line(c, outerAccent, 17, 121, 36, 95, 2);
    line(c, outerAccent, 79, 121, 60, 95, 2);
    for (let y = 89; y < 125; y += 12) px(c, outerAccent, 18 + (y % 7), y, 3, 1);
  }
  if (low) {
    polygon(c, outfitShade, [[28, 118], [68, 118], [81, 131], [70, 139], [26, 139], [14, 130]]);
    polygon(c, outfit, [[31, 118], [65, 118], [75, 130], [65, 138], [30, 138], [20, 130]]);
    px(c, "#302a2a", 33, 137, 11, 3);
    px(c, "#302a2a", 54, 137, 11, 3);
  }
}

function outfitAccent(value: string): string {
  return value === "#8e8170" ? "#f0e9db" : "#c4c2b8";
}

function paintHeadwear(c: PaintContext, parts: Partial<CharacterParts>) {
  if (isNone(parts.headwear)) return;
  const color = colorFor(parts.headwear, "#789b83");
  const accent = colorFor(parts.headwear, "#d4e2c6", true);
  if (parts.headwear === "headwear-hat") {
    ellipse(c, color, 48, 19, 30, 4);
    polygon(c, color, [[34, 19], [39, 7], [56, 7], [62, 19]]);
    line(c, accent, 21, 19, 75, 19, 1);
    for (let x = 28; x < 70; x += 7) px(c, accent, x, 17, 2, 1);
  } else {
    px(c, color, 49, 6, 3, 18);
    px(c, accent, 50, 6, 1, 16);
    px(c, "#d8c6a0", 48, 8, 5, 2);
  }
}

function paintAccessory(c: PaintContext, parts: Partial<CharacterParts>) {
  if (isNone(parts.accessory)) return;
  const color = colorFor(parts.accessory, "#719a83");
  const accent = colorFor(parts.accessory, "#d0e0bd", true);
  if (parts.accessory === "accessory-beads") {
    for (let i = 0; i < 7; i += 1) ellipse(c, color, 42 + i * 2, 69 + Math.abs(3 - i), 1, 2);
  } else {
    line(c, "#c3ab7a", 49, 68, 49, 85, 1);
    polygon(c, color, [[46, 82], [51, 82], [53, 87], [49, 92], [45, 87]]);
    px(c, accent, 48, 85, 2, 2);
  }
}

export function paintPixelCharacter(context: PaintContext, options: PixelCharacterOptions = {}): void {
  const defaults = defaultCharacterParts();
  const parts: Partial<CharacterParts> = { ...defaults, ...(options.parts ?? {}) };
  const pose = options.pose ?? "standing";
  const frame = Math.abs(Math.floor(options.frame ?? 0));
  context.imageSmoothingEnabled = false;

  if (options.includeBackdrop !== false) paintBackdrop(context, parts.backdrop ?? "backdrop-mist");
  const hairId = parts.hair ?? "hair-topknot";
  const hair = colorFor(hairId, "#171719");
  const hairShade = colorFor(hairId, "#51404a", true);
  const skin = colorFor(parts.face, "#d8b293");
  const eye = colorFor(parts.eyes, "#241f20");
  const eyeLight = colorFor(parts.eyes, "#eee0ce", true);

  if (pose === "walking" || pose === "combat" || pose === "attack") paintSword(context, parts.weapon ?? "weapon-straight-sword", pose);
  paintHairBack(context, hairId, hair, hairShade, frame);
  paintRobe(context, parts, pose, frame);

  // Neck, hands and face.
  px(context, skin, 44, 54, 9, 12);
  px(context, "#9f725f", 45, 62, 8, 2);
  ellipse(context, skin, 48, 39, 13, 16);
  paintFace(context, parts, skin, eye, eyeLight);

  // Hairline and separated fringe locks.
  paintHairFront(context, hairId, hair, hairShade);
  paintHeadwear(context, parts);
  paintAccessory(context, parts);

  // Hands, sleeve cuffs and embroidered trim.
  px(context, skin, 15, 98, 5, 7);
  px(context, skin, 76, 98, 5, 7);
  line(context, "#cdbb9a", 18, 101, 23, 95, 1);
  line(context, "#cdbb9a", 78, 101, 73, 95, 1);
  px(context, "#b8a78c", 25, 127, 7, 2);
  px(context, "#b8a78c", 64, 127, 7, 2);

  if (pose !== "meditating" && pose !== "sitting") {
    polygon(context, "#171719", [[25, 124], [40, 126], [39, 136], [26, 137], [20, 133]]);
    polygon(context, "#171719", [[58, 126], [73, 124], [78, 133], [71, 137], [58, 136]]);
    px(context, "#7d8585", 24, 134, 16, 3);
    px(context, "#7d8585", 58, 134, 16, 3);
  }

  if (pose === "attack") {
    for (let i = 0; i < 6; i += 1) {
      line(context, i % 2 ? "#a9c8cf" : "#e5e7dc", 71 + i * 2, 51 - i * 2, 91, 40 + i * 2, 1);
    }
    px(context, "#f2dfb3", 85, 37, 4, 2);
  } else if (pose === "combat") {
    px(context, "#d6c39b", 69, 89, 6, 2);
  }

  // Small woven highlights keep large robe planes readable at native size.
  for (let y = 91; y < 119; y += 7) {
    px(context, "#f5eee0", 34 + (y % 5), y, 2, 1);
    px(context, outfitAccent(colorFor(parts.outfit, "#8e8170", true)), 61 - (y % 4), y + 2, 2, 1);
  }
}

export function paintPixelCharacterPortrait(context: PaintContext, parts?: Partial<CharacterParts>): void {
  paintPixelCharacter(context, { parts, pose: "standing", includeBackdrop: true });
}
