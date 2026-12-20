import type { CharacterParts, CharacterPartSlot } from "@/jianghu/character-assets";

export type CharacterSvgLayer = {
  slot: CharacterPartSlot;
  assetId: string;
  src: string;
};

/** Project-authored SVG layers. IDs are the persisted save IDs, not filenames guessed at runtime. */
const ASSETS: Partial<Record<CharacterPartSlot, Record<string, string>>> = {
  backdrop: {
    "backdrop-mist": "backdrop/backdrop-mist.svg",
    "backdrop-bamboo": "backdrop/backdrop-mist.svg",
    "backdrop-ink": "backdrop/backdrop-mist.svg",
  },
  build: {
    "build-trained": "build/build-trained.svg",
    "build-slim": "build/build-trained.svg",
    "build-broad": "build/build-trained.svg",
  },
  outfit: { "outfit-ivory": "outfit/outfit-ivory.svg" },
  outerwear: { "outerwear-mantle": "outerwear/outerwear-mantle.svg" },
  belt: { "belt-sash": "belt/belt-sash.svg" },
  face: {
    "face-angular": "face/face-angular.svg",
    "face-refined": "face/face-angular.svg",
    "face-weathered": "face/face-angular.svg",
  },
  eyes: {
    "eyes-sharp": "eyes/eyes-sharp.svg",
    "eyes-calm": "eyes/eyes-sharp.svg",
    "eyes-tired": "eyes/eyes-sharp.svg",
  },
  hair: {
    "hair-topknot": "hair/hair-topknot.svg",
    "hair-long": "hair/hair-topknot.svg",
    "hair-braid": "hair/hair-topknot.svg",
  },
  headwear: { "headwear-pin": "headwear/headwear-pin.svg" },
  accessory: {
    "accessory-jade": "accessory/accessory-jade.svg",
    "accessory-beads": "accessory/accessory-jade.svg",
  },
  weapon: {
    "weapon-straight-sword": "weapon/weapon-straight-sword.svg",
    "weapon-sheathed": "weapon/weapon-straight-sword.svg",
    "weapon-spear": "weapon/weapon-straight-sword.svg",
  },
  expression: {
    "expression-composed": "expression/expression-composed.svg",
    "expression-determined": "expression/expression-determined.svg",
    "expression-smirk": "expression/expression-smirk.svg",
  },
};

export const CHARACTER_SVG_PACK = {
  id: "murim-manwha-v1",
  width: 640,
  height: 800,
  root: "/assets/characters/murim-manwha-v1",
} as const;

export const CHARACTER_SVG_LAYER_ORDER: readonly CharacterPartSlot[] = [
  "backdrop",
  "build",
  "outfit",
  "outerwear",
  "belt",
  "face",
  "eyes",
  "hair",
  "headwear",
  "accessory",
  "weapon",
  "expression",
];

export function resolveCharacterSvgLayers(parts: CharacterParts): CharacterSvgLayer[] {
  return CHARACTER_SVG_LAYER_ORDER.flatMap((slot) => {
    const assetId = parts[slot];
    const file = ASSETS[slot]?.[assetId];
    return file ? [{
      slot,
      assetId,
      src: `${CHARACTER_SVG_PACK.root}/${file}`,
    }] : [];
  });
}
