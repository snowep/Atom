import type { Place } from "@/jianghu/engine";
import { defaultCharacterParts, type CharacterParts } from "@/jianghu/character-assets";
import { paintPixelCharacter } from "./pixelCharacterAssets";
import { paintPixelArchitecture, type PixelArchitectureKind } from "./pixelEnvironmentAssets";
import { paintPixelCreature, type PixelCreatureKind, paintPixelProp, type PixelPropKind } from "./pixelEntityAssets";

export const LANDSCAPE_WIDTH = 480;
export const LANDSCAPE_HEIGHT = 270;

type Architecture = { kind: PixelArchitectureKind; x: number; scale: number };
type Creature = { kind: PixelCreatureKind; x: number; scale: number };
type Prop = { kind: PixelPropKind; x: number; scale: number };
type Character = { role: "hero" | "elder" | "merchant" | "guard" | "disciple"; x: number; scale: number; pose?: "standing" | "walking" | "combat" };
type LandscapePreset = {
  sky: [string, string];
  far: string;
  middle: string;
  near: string;
  ground: string;
  night?: boolean;
  water?: boolean;
  waterfall?: boolean;
  architecture: Architecture[];
  creatures?: Creature[];
  props?: Prop[];
  characters?: Character[];
};

const presets: Record<Place, LandscapePreset> = {
  village: {
    sky: ["#293d50", "#d59a75"], far: "#83908a", middle: "#5c756c", near: "#3c574a", ground: "#61533f",
    architecture: [{ kind: "sakura-tree", x: 86, scale: 1.35 }, { kind: "sect-pavilion", x: 356, scale: 0.72 }, { kind: "lantern-post", x: 430, scale: 0.9 }],
    characters: [{ role: "hero", x: 205, scale: 0.48, pose: "walking" }, { role: "elder", x: 276, scale: 0.36 }],
  },
  forest: {
    sky: ["#29434b", "#a9b8a1"], far: "#829890", middle: "#4e7160", near: "#294a37", ground: "#38543c",
    architecture: [{ kind: "sakura-tree", x: 388, scale: 1.12 }, { kind: "herb-shelf", x: 95, scale: 0.95 }],
    creatures: [{ kind: "shadow-wolf", x: 315, scale: 1.8 }], props: [{ kind: "herb-patch", x: 425, scale: 1.5 }],
    characters: [{ role: "hero", x: 205, scale: 0.46, pose: "combat" }],
  },
  valley: {
    sky: ["#557b8c", "#d6d8c4"], far: "#aab5b0", middle: "#72898a", near: "#4d6d68", ground: "#637354",
    water: true, waterfall: true,
    architecture: [{ kind: "stone-bridge", x: 338, scale: 1.55 }, { kind: "sakura-tree", x: 86, scale: 1.22 }],
    creatures: [{ kind: "mountain-deer", x: 370, scale: 1.7 }], props: [{ kind: "spirit-lotus", x: 430, scale: 1.55 }],
    characters: [{ role: "hero", x: 185, scale: 0.44, pose: "walking" }],
  },
  sect: {
    sky: ["#586d84", "#e0d9c7"], far: "#aeb9b6", middle: "#778b90", near: "#50696b", ground: "#5e6060",
    waterfall: true,
    architecture: [{ kind: "sakura-tree", x: 72, scale: 1.18 }, { kind: "sect-pavilion", x: 338, scale: 1.28 }, { kind: "red-gate", x: 435, scale: 1.1 }, { kind: "banner", x: 225, scale: 0.92 }],
    props: [{ kind: "weapon-rack", x: 105, scale: 1.0 }, { kind: "training-dummy", x: 152, scale: 1.55 }],
    characters: [{ role: "disciple", x: 205, scale: 0.43 }, { role: "elder", x: 268, scale: 0.42 }],
  },
  shrine: {
    sky: ["#171d38", "#55516b"], far: "#68747c", middle: "#485a65", near: "#2d4046", ground: "#484342", night: true,
    architecture: [{ kind: "red-gate", x: 338, scale: 1.48 }, { kind: "lantern-post", x: 120, scale: 1.28 }, { kind: "banner", x: 420, scale: 0.9 }],
    props: [{ kind: "stone-lantern", x: 90, scale: 1.4 }],
    characters: [{ role: "elder", x: 210, scale: 0.46 }],
  },
  market: {
    sky: ["#4a4653", "#d79b70"], far: "#92958c", middle: "#657868", near: "#455b4a", ground: "#796147",
    architecture: [{ kind: "sakura-tree", x: 80, scale: 0.95 }, { kind: "herb-shelf", x: 356, scale: 1.05 }, { kind: "banner", x: 260, scale: 0.95 }, { kind: "lantern-post", x: 430, scale: 0.85 }],
    props: [{ kind: "market-crates", x: 410, scale: 1.3 }, { kind: "medicine-basket", x: 450, scale: 1.4 }],
    characters: [{ role: "merchant", x: 205, scale: 0.44 }, { role: "guard", x: 280, scale: 0.4 }],
  },
  "river-town": {
    sky: ["#425767", "#d4a17d"], far: "#9ba49a", middle: "#658078", near: "#3f625e", ground: "#6b624e",
    water: true,
    architecture: [{ kind: "stone-bridge", x: 300, scale: 1.6 }, { kind: "lantern-post", x: 105, scale: 1.0 }, { kind: "sakura-tree", x: 430, scale: 0.9 }],
    creatures: [{ kind: "wild-hare", x: 390, scale: 1.6 }], props: [{ kind: "market-crates", x: 160, scale: 1.15 }],
    characters: [{ role: "merchant", x: 200, scale: 0.42 }, { role: "hero", x: 250, scale: 0.42 }],
  },
  "mountain-pass": {
    sky: ["#3d556e", "#d0cdbd"], far: "#9ca8a8", middle: "#6e7e83", near: "#49575b", ground: "#5a554d",
    architecture: [{ kind: "red-gate", x: 355, scale: 1.28 }, { kind: "banner", x: 100, scale: 0.88 }],
    creatures: [{ kind: "iron-tusk-boar", x: 300, scale: 2.0 }], props: [{ kind: "ore-vein", x: 420, scale: 1.5 }],
    characters: [{ role: "guard", x: 165, scale: 0.45 }, { role: "hero", x: 220, scale: 0.43, pose: "combat" }],
  },
  "abandoned-mine": {
    sky: ["#151b2b", "#424451"], far: "#687078", middle: "#495057", near: "#303a3b", ground: "#51473e", night: true,
    architecture: [{ kind: "lantern-post", x: 125, scale: 1.2 }, { kind: "weapon-rack", x: 405, scale: 0.9 }],
    creatures: [{ kind: "cave-bat", x: 342, scale: 1.75 }], props: [{ kind: "ore-vein", x: 280, scale: 1.6 }, { kind: "campfire", x: 90, scale: 1.3 }],
    characters: [{ role: "hero", x: 210, scale: 0.46 }],
  },
  "hidden-grove": {
    sky: ["#202d3e", "#75817a"], far: "#8c9b8b", middle: "#5d7866", near: "#344f40", ground: "#435541",
    water: true,
    architecture: [{ kind: "stone-bridge", x: 120, scale: 1.15 }, { kind: "sakura-tree", x: 285, scale: 1.55 }, { kind: "lantern-post", x: 430, scale: 0.9 }],
    creatures: [{ kind: "jade-crane", x: 355, scale: 1.8 }], props: [{ kind: "spirit-lotus", x: 175, scale: 1.5 }],
    characters: [{ role: "elder", x: 210, scale: 0.45 }],
  },
};

const roleParts: Record<Character["role"], Partial<CharacterParts>> = {
  hero: { ...defaultCharacterParts(), outfit: "outfit-ivory", outerwear: "outerwear-cloak", expression: "expression-determined", backdrop: "backdrop-ink" },
  elder: { ...defaultCharacterParts(), face: "face-weathered", eyes: "eyes-tired", hair: "hair-long", outfit: "outfit-moon", outerwear: "outerwear-mantle", weapon: "weapon-spear" },
  merchant: { ...defaultCharacterParts(), hair: "hair-braid", outfit: "outfit-river", outerwear: "outerwear-none", headwear: "headwear-hat", accessory: "accessory-beads", weapon: "weapon-sheathed", expression: "expression-smirk" },
  guard: { ...defaultCharacterParts(), outfit: "outfit-charcoal", outerwear: "outerwear-mantle", weapon: "weapon-spear", expression: "expression-determined" },
  disciple: { ...defaultCharacterParts(), outfit: "outfit-azure", outerwear: "outerwear-none", headwear: "headwear-pin" },
};

function px(context: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1) {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function polygon(context: CanvasRenderingContext2D, color: string, points: ReadonlyArray<readonly [number, number]>) {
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
    for (let i = 0; i < xs.length - 1; i += 2) px(context, color, Math.ceil(xs[i]), y, Math.max(1, Math.floor(xs[i + 1] - xs[i]) + 1));
  }
}

function seeded(seed: string) {
  let value = 2166136261;
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return () => {
    value = Math.imul(value ^ (value >>> 15), 2246822507);
    value ^= value >>> 13;
    return (value >>> 0) / 4294967296;
  };
}

function paintSky(context: CanvasRenderingContext2D, preset: LandscapePreset, random: () => number) {
  for (let y = 0; y < 154; y += 3) {
    const blend = y / 154;
    px(context, blend < 0.56 ? preset.sky[0] : preset.sky[1], 0, y, LANDSCAPE_WIDTH, 3);
    if (y % 9 === 0) {
      for (let x = 0; x < LANDSCAPE_WIDTH; x += 6) {
        if ((x + y) % 4 === 0) px(context, "rgba(226,225,207,.12)", x + (y % 12), y + 2, 3, 1);
      }
    }
  }
  const moonColor = preset.night ? "#e0e3e2" : "#f2dfb6";
  const radius = preset.night ? 17 : 21;
  for (let y = -radius; y <= radius; y += 1) {
    const half = Math.round(Math.sqrt(radius * radius - y * y));
    px(context, moonColor, 394 - half, 48 + y, half * 2, 1);
  }
  px(context, "#fff1cf", 388, 35, 8, 2);
  for (let i = 0; i < 7; i += 1) {
    const x = random() * 480;
    const y = 28 + random() * 80;
    px(context, "rgba(237,235,220,.42)", x, y, 26 + random() * 34, 2);
    px(context, "rgba(237,235,220,.3)", x + 8, y - 3, 13, 2);
  }
  if (preset.night) {
    for (let i = 0; i < 85; i += 1) px(context, i % 3 ? "#c1c8c5" : "#e5d7b7", random() * 480, random() * 140, 1, 1);
  }
}

function mountainRange(context: CanvasRenderingContext2D, base: number, height: number, tone: string, shadow: string, random: () => number, detail: number) {
  const peaks = [0.07, 0.2, 0.34, 0.47, 0.61, 0.76, 0.9].map((position, index) => ({
    x: position * LANDSCAPE_WIDTH,
    h: height * (0.52 + random() * 0.48) * (index % 2 ? 0.84 : 1),
    width: 45 + random() * 42,
  }));
  for (let x = 0; x < LANDSCAPE_WIDTH; x += 1) {
    let top = base;
    for (const peak of peaks) {
      const distance = Math.abs(x - peak.x) / peak.width;
      if (distance < 1) {
        const ridge = base - peak.h * (1 - distance) + Math.sin(x / 8) * 2 + (random() - 0.5) * detail;
        top = Math.min(top, ridge);
      }
    }
    const y = Math.round(top);
    px(context, tone, x, y, 1, LANDSCAPE_HEIGHT - y);
    if (x % 3 === 0) px(context, shadow, x, y + 5, 1, Math.max(1, base - y - 8));
    if (top < base - height * 0.72 && x % 5 === 0) px(context, "#d4d4c6", x, y, 2, 2);
  }
  for (const peak of peaks) {
    const y = Math.round(base - peak.h);
    polygon(context, "#d7d8ca", [[peak.x - 12, y + 18], [peak.x, y], [peak.x + 13, y + 18], [peak.x + 6, y + 13], [peak.x, y + 16], [peak.x - 6, y + 12]]);
  }
}

function pine(context: CanvasRenderingContext2D, x: number, base: number, height: number, width: number, color: string) {
  px(context, "#49392f", x - 2, base - height * 0.32, 4, height * 0.32);
  for (let layer = 0; layer < 6; layer += 1) {
    const y = base - height + layer * height * 0.13;
    const half = width * (0.18 + layer * 0.15);
    for (let row = 0; row < 8; row += 1) {
      const span = half * (row + 1) / 8;
      px(context, layer % 2 ? color : "#244437", x - span, y + row * 1.4, span * 2, 2);
    }
  }
  px(context, "#a3a18a", x - 3, base - height + 13, 3, 1);
}

function bamboo(context: CanvasRenderingContext2D, x: number, base: number, random: () => number) {
  for (let stalk = 0; stalk < 8; stalk += 1) {
    const sx = x + stalk * 6;
    const top = base - 65 - random() * 52;
    px(context, "#698c55", sx, top, 3, base - top);
    for (let y = top + 8; y < base; y += 13) {
      px(context, "#b7c987", sx - 1, y, 5, 1);
      px(context, "#4b6d45", sx + 3, y - 4, 8, 2);
    }
  }
}

function paintForest(context: CanvasRenderingContext2D, place: Place, random: () => number) {
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 37 + 17) % LANDSCAPE_WIDTH;
    const base = 228 + (i % 4) * 8;
    if (place === "forest" || place === "hidden-grove") bamboo(context, x, base, random);
    else pine(context, x, base, 48 + random() * 42, 12 + random() * 8, i % 2 ? "#365b43" : "#294a3b");
  }
}

function paintGround(context: CanvasRenderingContext2D, preset: LandscapePreset, random: () => number) {
  px(context, preset.ground, 0, 220, LANDSCAPE_WIDTH, 50);
  for (let i = 0; i < 1200; i += 1) {
    const x = random() * LANDSCAPE_WIDTH;
    const y = 220 + random() * 49;
    px(context, i % 3 ? "rgba(25,31,30,.22)" : "rgba(218,207,181,.28)", x, y, 1 + random() * 3, 1);
  }
  for (let x = 0; x < LANDSCAPE_WIDTH; x += 8) {
    px(context, "rgba(224,215,192,.28)", x, 219 + (x % 3), 4, 1);
  }
  polygon(context, "#796b59", [[0, 270], [0, 250], [80, 241], [160, 249], [250, 236], [340, 244], [480, 232], [480, 270]]);
  for (let row = 0; row < 7; row += 1) {
    const x = row * 68 - 8;
    px(context, row % 2 ? "#a6977d" : "#4d4a45", x, 252 + row % 3 * 4, 47, 2);
  }
}

function paintWater(context: CanvasRenderingContext2D, preset: LandscapePreset, random: () => number) {
  if (!preset.water) return;
  polygon(context, "#31596a", [[0, 224], [68, 220], [132, 228], [188, 215], [256, 222], [326, 210], [400, 216], [480, 204], [480, 250], [0, 258]]);
  for (let i = 0; i < 260; i += 1) {
    const x = random() * 480;
    const y = 218 + random() * 32;
    px(context, i % 4 ? "#719da0" : "#bfd0bd", x, y, 3 + random() * 9, 1);
  }
  px(context, "#d7d1b8", 0, 221, 480, 1);
}

function paintWaterfall(context: CanvasRenderingContext2D, preset: LandscapePreset) {
  if (!preset.waterfall) return;
  const x = 432;
  px(context, "#475d65", x - 7, 115, 24, 93);
  for (let i = 0; i < 9; i += 1) {
    const offset = (i % 3) * 3;
    px(context, i % 2 ? "#b7c9c5" : "#dbe1d5", x + offset, 116, 2, 84 - offset * 2);
  }
  px(context, "#d6ddd0", x - 5, 200, 27, 2);
  for (let i = 0; i < 13; i += 1) px(context, "#c1d0c7", x - 12 + i * 3, 203 + (i % 3) * 2, 2, 1);
}

function paintMist(context: CanvasRenderingContext2D, random: () => number) {
  context.save();
  for (let band = 0; band < 5; band += 1) {
    context.globalAlpha = 0.17 - band * 0.018;
    const y = 104 + band * 22;
    for (let x = -20 + band * 27; x < 500; x += 116) {
      px(context, "#e3e4d8", x + random() * 10, y + random() * 10, 70 + random() * 28, 4);
      px(context, "#e3e4d8", x + 20, y - 5 + random() * 8, 38, 3);
    }
  }
  context.restore();
}

function paintCharacters(context: CanvasRenderingContext2D, characters: Character[] = []) {
  for (const person of characters) {
    context.save();
    context.translate(person.x, 224);
    context.scale(person.scale, person.scale);
    paintPixelCharacter(context, {
      parts: roleParts[person.role],
      pose: person.pose ?? "standing",
      includeBackdrop: false,
    });
    context.restore();
  }
}

export function paintDetailedLandscape(context: CanvasRenderingContext2D, place: Place): void {
  const preset = presets[place];
  const random = seeded(place);
  context.save();
  context.imageSmoothingEnabled = false;
  context.globalAlpha = 1;
  context.clearRect(0, 0, LANDSCAPE_WIDTH, LANDSCAPE_HEIGHT);

  paintSky(context, preset, random);
  mountainRange(context, 176, 126, preset.far, "#647778", random, 2.2);
  mountainRange(context, 202, 104, preset.middle, "#405d5c", random, 2.8);
  mountainRange(context, 224, 72, preset.near, "#2e4a43", random, 3.2);
  paintWater(context, preset, random);
  paintWaterfall(context, preset);
  paintForest(context, place, random);
  paintMist(context, random);
  paintGround(context, preset, random);

  for (const item of preset.architecture) paintPixelArchitecture(context, item.kind, item.x, 248, item.scale);
  preset.props?.forEach((item) => paintPixelProp(context, item.kind, item.x, 260, item.scale));
  preset.creatures?.forEach((item) => paintPixelCreature(context, item.kind, item.x, 258, item.scale));
  paintCharacters(context, preset.characters);

  // Foreground stonework, scattered petals and lantern glints.
  for (let row = 0; row < 8; row += 1) {
    const y = 246 + row * 3;
    for (let x = (row % 2) * 22; x < 480; x += 44) {
      px(context, row % 2 ? "#5f5c55" : "#a3957e", x, y, 25 + (x % 3) * 3, 1);
      px(context, "rgba(225,215,190,.2)", x + 2, y + 1, 11, 1);
    }
  }
  for (let i = 0; i < 38; i += 1) {
    const x = random() * 480;
    const y = 90 + random() * 158;
    px(context, place === "sect" || place === "village" || place === "hidden-grove" ? "#e2a9b5" : "#c8c7b0", x, y, 2, 1);
  }
  context.restore();
}
