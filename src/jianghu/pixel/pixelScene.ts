import type { Place } from "@/jianghu/engine";
import { defaultCharacterParts, type CharacterParts } from "@/jianghu/character-assets";
import { paintPixelCharacter } from "./pixelCharacterAssets";
import { paintPixelArchitecture, type PixelArchitectureKind } from "./pixelEnvironmentAssets";
import { paintPixelCreature, paintPixelProp, type PixelCreatureKind, type PixelPropKind } from "./pixelEntityAssets";

export const W = 320;
export const H = 120;
type Ctx = CanvasRenderingContext2D;
type Feature = "house" | "pagoda" | "stall" | "pine" | "bamboo" | "blossom" | "water" | "rock" | "mine" | "gate";
type Scene = {
  sky: [string, string];
  hills: [string, string, string];
  ground: [string, string, string];
  night?: boolean;
  f: Feature[];
  who: Who[];
  creatures?: Array<{ kind: PixelCreatureKind; x: number; scale?: number }>;
  props?: Array<{ kind: PixelPropKind; x: number; scale?: number }>;
};
type Who = "hero" | "elder" | "merchant" | "guard" | "disciple";

const dusk: [string, string] = ["#27405a", "#d99a6c"];
const day: [string, string] = ["#5d86a0", "#d7e0c8"];
const night: [string, string] = ["#10162b", "#4a4d6b"];
const green: [string, string, string] = ["#8aa39a", "#4f7564", "#294a3b"];
const slate: [string, string, string] = ["#97a3ad", "#5e6f7d", "#37454f"];
const grass: [string, string, string] = ["#4c6b3c", "#38532f", "#7f9a55"];
const dirt: [string, string, string] = ["#8a6c49", "#6c5238", "#b39468"];
const stone: [string, string, string] = ["#6d7074", "#53565b", "#94979a"];

const scenes: Record<Place, Scene> = {
  village: { sky: dusk, hills: green, ground: dirt, f: ["pine", "house", "blossom"], who: ["hero", "elder"] },
  forest: { sky: day, hills: green, ground: grass, f: ["bamboo", "pine", "rock"], who: ["hero"], creatures: [{ kind: "shadow-wolf", x: 224 }], props: [{ kind: "herb-patch", x: 270 }] },
  valley: { sky: day, hills: slate, ground: grass, f: ["water", "blossom", "rock"], who: ["hero"], creatures: [{ kind: "mountain-deer", x: 238 }], props: [{ kind: "spirit-lotus", x: 266 }] },
  sect: { sky: day, hills: slate, ground: stone, f: ["pagoda", "gate", "pine"], who: ["disciple", "elder", "hero"], props: [{ kind: "weapon-rack", x: 28 }, { kind: "training-dummy", x: 260 }] },
  shrine: { sky: night, hills: slate, ground: stone, night: true, f: ["gate", "pagoda", "pine"], who: ["elder"], props: [{ kind: "stone-lantern", x: 260 }] },
  market: { sky: dusk, hills: green, ground: dirt, f: ["house", "stall", "blossom"], who: ["merchant", "hero", "guard"], creatures: [{ kind: "mountain-pheasant", x: 228 }], props: [{ kind: "market-crates", x: 260 }, { kind: "medicine-basket", x: 290 }] },
  "river-town": { sky: dusk, hills: green, ground: dirt, f: ["water", "house", "stall"], who: ["merchant", "hero"], creatures: [{ kind: "wild-hare", x: 228 }], props: [{ kind: "market-crates", x: 260 }] },
  "mountain-pass": { sky: day, hills: slate, ground: stone, f: ["rock", "gate", "pine"], who: ["guard", "hero"], creatures: [{ kind: "iron-tusk-boar", x: 224 }], props: [{ kind: "ore-vein", x: 265 }] },
  "abandoned-mine": { sky: night, hills: slate, ground: dirt, night: true, f: ["mine", "rock"], who: ["hero"], creatures: [{ kind: "cave-bat", x: 226 }], props: [{ kind: "stone-lantern", x: 36, scale: 0.8 }, { kind: "campfire", x: 82 }, { kind: "ore-vein", x: 267 }] },
  "hidden-grove": { sky: night, hills: green, ground: grass, night: true, f: ["water", "bamboo", "blossom"], who: ["elder"], creatures: [{ kind: "jade-crane", x: 224 }], props: [{ kind: "spirit-lotus", x: 266 }] },
};

function seeded(text: string) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507);
    s ^= s >>> 13;
    return (s >>> 0) / 4294967296;
  };
}

const R = (c: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

const tri = (c: Ctx, color: string, cx: number, y: number, half: number, h: number) => {
  for (let i = 0; i < h; i++) {
    const w = Math.round((half * (i + 1)) / h);
    R(c, color, cx - w, y + i, w * 2 + 1);
  }
};

function roof(c: Ctx, x: number, y: number, w: number) {
  for (let i = 0; i < 9; i++) {
    R(c, i % 3 === 0 ? "#4b5a66" : "#29343f", x - i, y + i, w + i * 2);
    for (let t = x - i + (i % 2) * 2; t < x + w + i; t += 4) R(c, "#1a222b", t, y + i);
  }
  R(c, "#c9a45c", x - 1, y - 1, w + 2);
  R(c, "#29343f", x - 11, y + 7, 3, 2);
  R(c, "#29343f", x + w + 8, y + 7, 3, 2);
}

function building(c: Ctx, x: number, base: number, w: number, lit: string) {
  const y = base - 24;
  R(c, "#c8b08a", x, y, w, 24);
  for (let i = 0; i <= w; i += 11) R(c, "#6b3527", x + i, y, 2, 24);
  R(c, "#6b3527", x, y + 9, w, 1);
  for (let i = 4; i + 6 < w; i += 11) {
    R(c, "#3a241c", x + i, y + 12, 6, 7);
    R(c, lit, x + i + 1, y + 13, 4, 5);
    R(c, "#3a241c", x + i + 3, y + 13, 1, 5);
  }
  R(c, "#55565a", x - 2, base, w + 6, 3);
  roof(c, x, y - 9, w);
  for (const lx of [x - 4, x + w + 3]) {
    R(c, "#e2c15a", lx + 1, y + 2);
    R(c, "#b8352c", lx, y + 3, 4, 5);
    R(c, "#f08a4b", lx + 1, y + 4, 2, 3);
    R(c, "#e2c15a", lx + 1, y + 8, 2, 3);
  }
}

const painters: Record<Feature, (c: Ctx, x: number, base: number, rnd: () => number, s: Scene) => void> = {
  house: (c, x, base, _r, s) => building(c, x - 24, base, 46, s.night ? "#ffd36b" : "#e9a94f"),
  pagoda: (c, x, base, _r, s) => {
    building(c, x - 22, base, 44, s.night ? "#ffd36b" : "#e9a94f");
    R(c, "#c8b08a", x - 12, base - 45, 24, 12);
    roof(c, x - 13, base - 54, 26);
    R(c, "#c9a45c", x, base - 61, 2, 7);
  },
  stall: (c, x, base, rnd) => {
    R(c, "#4a2f20", x - 18, base - 20, 2, 20);
    R(c, "#4a2f20", x + 17, base - 20, 2, 20);
    for (let i = 0; i < 39; i += 3) R(c, i % 6 ? "#e8d9b5" : "#a8372f", x - 19 + i, base - 24, 3, 6 + (i % 2));
    R(c, "#7a5436", x - 19, base - 8, 39, 8);
    for (let i = 0; i < 24; i++) R(c, ["#d8742f", "#7fa044", "#b8352c", "#e2c15a"][i % 4], x - 17 + i * 1.5, base - 10 - rnd() * 2, 2, 2);
  },
  pine: (c, x, base, rnd) => {
    R(c, "#3d2b20", x - 2, base - 16, 4, 16);
    for (let i = 0; i < 5; i++) tri(c, i % 2 ? "#1f4a37" : "#173a2c", x, base - 54 + i * 8, 8 + i * 2, 14);
    for (let i = 0; i < 70; i++) {
      const d = rnd() * 40;
      R(c, "#4f7d52", x + (rnd() - 0.6) * d * 0.6, base - 52 + d);
    }
  },
  bamboo: (c, x, base, rnd) => {
    for (let k = -18; k <= 18; k += 6) {
      const h = 45 + rnd() * 25;
      R(c, "#6f9a4a", x + k, base - h, 2, h);
      for (let y = base - 8; y > base - h; y -= 9) R(c, "#c2d286", x + k - 1, y, 4, 1);
      for (let i = 0; i < 12; i++) R(c, rnd() > 0.5 ? "#4f7d3c" : "#8fb35a", x + k + rnd() * 10 - 5, base - h + rnd() * 22, 4, 1);
    }
  },
  blossom: (c, x, base, rnd) => {
    R(c, "#4a3028", x - 2, base - 22, 4, 22);
    R(c, "#4a3028", x - 9, base - 27, 8, 3);
    R(c, "#4a3028", x + 2, base - 31, 9, 3);
    for (let i = 0; i < 280; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd());
      R(c, ["#e7a0b1", "#c96f89", "#f6cbd2"][i % 3], x + Math.cos(a) * d * 19, base - 34 + Math.sin(a) * d * 13, 2, 2);
    }
    for (let i = 0; i < 25; i++) R(c, "#f6cbd2", x + rnd() * 44 - 22, base - 20 + rnd() * 24);
  },
  water: (c, x, base, rnd) => {
    for (let i = 0; i < 12; i++) R(c, i < 1 ? "#d9e6dc" : "#3f6f80", x - 34 - i * 2, base + 3 + i, 68 + i * 4);
    for (let i = 0; i < 60; i++) R(c, rnd() > 0.4 ? "#8fbfc4" : "#284d60", x - 40 + rnd() * 78, base + 4 + rnd() * 10, 2 + rnd() * 5);
    for (let i = 0; i < 5; i++) R(c, "#5f8a4a", x - 25 + rnd() * 50, base + 7 + rnd() * 6, 4, 2);
  },
  rock: (c, x, base, rnd) => {
    tri(c, "#4b5157", x, base - 18, 16, 19);
    tri(c, "#6c737a", x - 3, base - 18, 8, 17);
    tri(c, "#5b6268", x + 13, base - 9, 9, 10);
    for (let i = 0; i < 25; i++) R(c, rnd() > 0.5 ? "#8d9499" : "#4f6b45", x + rnd() * 16 - 8, base - rnd() * 9);
  },
  mine: (c, x, base, rnd) => {
    tri(c, "#4a453f", x, base - 46, 48, 47);
    for (let i = 0; i < 220; i++) {
      const y = rnd() * 44;
      R(c, rnd() > 0.5 ? "#625b52" : "#36322e", x + (rnd() - 0.5) * y * 1.9, base - 46 + y, 3, 2);
    }
    R(c, "#0b0908", x - 13, base - 23, 26, 24);
    for (const dx of [-15, 12]) R(c, "#7a5436", x + dx, base - 25, 4, 26);
    R(c, "#8f6540", x - 18, base - 28, 37, 4);
    for (let i = 0; i < 14; i++) R(c, "#6c737a", x - 14 + i * 2 - i, base + 1 + i, 2 + i * 2, 1);
    R(c, "#ffd36b", x + 18, base - 18, 3, 4);
  },
  gate: (c, x, base) => {
    for (const dx of [-18, 15]) {
      R(c, "#8e2f27", x + dx, base - 36, 4, 36);
      R(c, "#c2503c", x + dx, base - 36, 1, 36);
      R(c, "#55565a", x + dx - 2, base - 2, 8, 3);
    }
    R(c, "#8e2f27", x - 22, base - 30, 45, 3);
    roof(c, x - 16, base - 45, 33);
    R(c, "#2b1c16", x - 7, base - 35, 15, 6);
    for (let i = -5; i < 6; i += 3) R(c, "#e2c15a", x + i, base - 33, 2, 2);
  },
};

const npcParts: Record<Who, Partial<CharacterParts>> = {
  hero: { ...defaultCharacterParts(), outfit: "outfit-ivory", outerwear: "outerwear-cloak", expression: "expression-determined", backdrop: "backdrop-ink" },
  elder: { ...defaultCharacterParts(), face: "face-weathered", eyes: "eyes-tired", hair: "hair-long", outfit: "outfit-moon", outerwear: "outerwear-mantle", weapon: "weapon-spear", expression: "expression-composed" },
  merchant: { ...defaultCharacterParts(), hair: "hair-braid", outfit: "outfit-river", outerwear: "outerwear-none", headwear: "headwear-hat", accessory: "accessory-beads", weapon: "weapon-sheathed", expression: "expression-smirk" },
  guard: { ...defaultCharacterParts(), hair: "hair-topknot", outfit: "outfit-charcoal", outerwear: "outerwear-mantle", weapon: "weapon-spear", expression: "expression-determined" },
  disciple: { ...defaultCharacterParts(), outfit: "outfit-azure", outerwear: "outerwear-none", headwear: "headwear-pin", weapon: "weapon-straight-sword" },
};

const sceneArchitecture: Partial<Record<Place, Array<{ kind: PixelArchitectureKind; x: number; scale: number }>>> = {
  village: [{ kind: "sakura-tree", x: 42, scale: 0.48 }, { kind: "lantern-post", x: 287, scale: 0.42 }],
  forest: [{ kind: "sakura-tree", x: 286, scale: 0.38 }, { kind: "herb-shelf", x: 42, scale: 0.34 }],
  valley: [{ kind: "stone-bridge", x: 270, scale: 0.58 }],
  sect: [{ kind: "sect-pavilion", x: 72, scale: 0.42 }, { kind: "red-gate", x: 286, scale: 0.39 }, { kind: "banner", x: 245, scale: 0.38 }],
  shrine: [{ kind: "red-gate", x: 282, scale: 0.43 }, { kind: "lantern-post", x: 48, scale: 0.42 }],
  market: [{ kind: "banner", x: 282, scale: 0.48 }, { kind: "herb-shelf", x: 42, scale: 0.35 }],
  "river-town": [{ kind: "stone-bridge", x: 274, scale: 0.56 }, { kind: "lantern-post", x: 44, scale: 0.36 }],
  "mountain-pass": [{ kind: "red-gate", x: 280, scale: 0.36 }, { kind: "banner", x: 42, scale: 0.34 }],
  "abandoned-mine": [{ kind: "lantern-post", x: 48, scale: 0.5 }, { kind: "weapon-rack", x: 282, scale: 0.34 }],
  "hidden-grove": [{ kind: "sakura-tree", x: 270, scale: 0.52 }, { kind: "stone-bridge", x: 55, scale: 0.42 }],
};

function character(c: Ctx, who: Who, x: number, base: number) {
  c.save();
  c.translate(x - 15, base - 44);
  c.scale(0.31, 0.31);
  paintPixelCharacter(c, {
    parts: npcParts[who],
    pose: who === "hero" ? "walking" : "standing",
    includeBackdrop: false,
  });
  c.restore();
}

export function paintScene(c: Ctx, place: Place) {
  const s = scenes[place];
  const rnd = seeded(place);
  c.imageSmoothingEnabled = false;

  // Banded sky with dithered transitions
  for (let y = 0; y < 76; y += 4) {
    c.globalAlpha = 1;
    R(c, s.sky[0], 0, y, W, 4);
    c.globalAlpha = y / 72;
    R(c, s.sky[1], 0, y, W, 4);
    for (let x = (y / 4) % 2; x < W; x += 4) R(c, s.sky[1], x, y + 3, 2, 1);
  }
  c.globalAlpha = 1;
  if (s.night) for (let i = 0; i < 90; i++) R(c, rnd() > 0.8 ? "#fff3c4" : "#9aa4c8", rnd() * W, rnd() * 50);
  for (let y = -9; y <= 9; y++) {
    const w = Math.round(Math.sqrt(81 - y * y));
    R(c, s.night ? "#e8ecf5" : "#ffe6a8", 252 - w, 22 + y, w * 2);
  }
  for (let i = 0; i < 6; i++) {
    const x = rnd() * W, y = 10 + rnd() * 30;
    c.globalAlpha = 0.45;
    R(c, "#f3ead8", x, y, 28, 3);
    R(c, "#f3ead8", x + 6, y - 2, 14, 2);
  }
  c.globalAlpha = 1;

  // Three ridges with lit slopes, texture and mist
  s.hills.forEach((color, layer) => {
    const base = 48 + layer * 16;
    const phase = rnd() * 9;
    let prev = base;
    for (let x = 0; x < W; x++) {
      const top = Math.round(base + Math.sin(x / (31 - layer * 6) + phase) * (13 - layer * 3) + Math.sin(x / 9 + phase) * 4 + rnd() * 2);
      R(c, color, x, top, 1, 100 - top);
      if (top < prev) R(c, "rgba(255,245,220,.35)", x, top, 1, 3);
      for (let k = 0; k < 3; k++) R(c, "rgba(0,0,0,.18)", x, top + 3 + rnd() * 25);
      prev = top;
    }
    for (let x = 0; x < W; x += 2)
      for (let y = 0; y < 6; y++) if ((x / 2 + y) % 2 === 0) R(c, "rgba(225,235,230,.22)", x, base + 10 + y);
  });

  // Ground
  R(c, s.ground[0], 0, 92, W, H - 92);
  for (let i = 0; i < 700; i++) R(c, s.ground[i % 3 === 0 ? 2 : 1], rnd() * W, 93 + rnd() * 27, 1 + rnd() * 3, 1);
  for (let x = 0; x < W; x += 2) R(c, s.ground[2], x, 91 + (rnd() > 0.6 ? 0 : 1), 1, 2);

  // Features sit to the right so the place name stays readable
  const slots = [292, 225, 135];
  s.f.forEach((f, i) => painters[f](c, slots[i], 98, rnd, s));
  sceneArchitecture[place]?.forEach((item) => paintPixelArchitecture(c, item.kind, item.x, 112, item.scale));
  s.props?.forEach((prop) => paintPixelProp(c, prop.kind, prop.x, 110, prop.scale ?? 1));
  s.creatures?.forEach((creature) => paintPixelCreature(c, creature.kind, creature.x, 109, creature.scale ?? 1));
  s.who.forEach((who, i) => character(c, who, 176 + i * 19 - (i === 2 ? 92 : 0), 108 + (i % 2) * 3));

  for (let i = 0; i < 45; i++)
    R(c, s.night ? "#d9f59a" : "rgba(255,240,210,.7)", rnd() * W, 50 + rnd() * 65);
}
