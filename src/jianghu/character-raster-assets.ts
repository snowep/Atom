import type { CharacterParts, CharacterPartSlot } from "@/jianghu/character-assets";

/**
 * Layered 2D character pack contract.
 *
 * Each selected part is a transparent WebP/PNG on the same 640x800 canvas.
 * Files are resolved by stable part ID, so adding art never changes save data.
 * Missing files are expected while the pack is being authored; the Canvas
 * procedural renderer remains the fallback until a complete portrait is present.
 */
export type CharacterRasterLayer = {
  slot: CharacterPartSlot;
  assetId: string;
  src: string;
  order: number;
  blend: GlobalCompositeOperation;
  opacity: number;
};

export const CHARACTER_RASTER_PACK = {
  id: "murim-ink-v1",
  version: 1,
  width: 640,
  height: 800,
  format: "webp",
  root: "/assets/characters/murim-ink-v1",
  license: "Project-owned artwork only; third-party art requires explicit redistribution permission.",
} as const;

/** Back-to-front order. Transparent images share one 640x800 alignment grid. */
export const CHARACTER_RASTER_LAYER_ORDER: readonly CharacterPartSlot[] = [
  "backdrop",
  "build",
  "outerwear",
  "outfit",
  "belt",
  "face",
  "eyes",
  "hair",
  "headwear",
  "accessory",
  "weapon",
  "expression",
];

export function resolveCharacterRasterLayers(parts: CharacterParts): CharacterRasterLayer[] {
  return CHARACTER_RASTER_LAYER_ORDER.map((slot, index) => {
    const assetId = parts[slot];
    return {
      slot,
      assetId,
      src: `${CHARACTER_RASTER_PACK.root}/${slot}/${assetId}.${CHARACTER_RASTER_PACK.format}`,
      order: index,
      blend: "source-over",
      opacity: 1,
    };
  });
}

/** Pack authoring checklist used by tests, tooling and future asset contributors. */
export const CHARACTER_RASTER_ASSET_REQUIREMENTS = {
  canvas: "640x800",
  background: "transparent except for the backdrop layer",
  alignment: "All layers use the same origin; do not crop to visible bounds.",
  naming: "{slot}/{stable-part-id}.webp",
  alpha: "Straight alpha, anti-aliased edges, no baked-in shadows from other slots.",
  layerRules: [
    "Back hair belongs behind face and clothing.",
    "Front hair belongs in the hair layer and must be painted with the face overlap.",
    "Weapons and accessories must remain separate from clothing.",
    "Expression layers may contain only facial feature overlays.",
  ],
} as const;
