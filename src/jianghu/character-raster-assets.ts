import type { CharacterParts, CharacterPartSlot } from "@/jianghu/character-assets";

export type CharacterRasterPose = "standing" | "combat" | "sitting" | "meditation";

export type CharacterRasterAsset = {
  /** Optional override for assets stored outside the standard slot path. */
  src?: string;
  /** Restrict a garment or part to compatible body builds. */
  compatibleBuilds?: readonly string[];
  /** Pose-specific art must declare the poses it supports. */
  compatiblePoses?: readonly CharacterRasterPose[];
  /** Restrict combinations such as a shoulder mantle to selected inner robes. */
  requires?: Partial<Record<CharacterPartSlot, readonly string[]>>;
};

export type CharacterRasterAssetManifest = Partial<
  Record<CharacterPartSlot, Record<string, CharacterRasterAsset>>
>;

export type CharacterRasterLayer = {
  slot: CharacterPartSlot;
  assetId: string;
  src: string;
  order: number;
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

/**
 * Register only files that actually exist in public/assets. Empty by default:
 * the compositor stays dormant until a complete base set has been added.
 */
export const CHARACTER_RASTER_ASSET_MANIFEST: CharacterRasterAssetManifest = {};

/** Back-to-front order on the shared transparent 640x800 canvas. */
export const CHARACTER_RASTER_LAYER_ORDER: readonly CharacterPartSlot[] = [
  "backdrop",
  "build",
  "outfit",
  "outerwear",
  "belt",
  "face",
  "eyes",
  "expression",
  "hair",
  "headwear",
  "accessory",
  "weapon",
];

export const CHARACTER_RASTER_REQUIRED_SLOTS = [
  "build",
  "face",
  "eyes",
  "hair",
  "outfit",
] as const satisfies readonly CharacterPartSlot[];

function isCompatible(
  asset: CharacterRasterAsset,
  parts: CharacterParts,
  pose: CharacterRasterPose,
): boolean {
  if (asset.compatibleBuilds && !asset.compatibleBuilds.includes(parts.build)) return false;
  if (asset.compatiblePoses && !asset.compatiblePoses.includes(pose)) return false;

  for (const [slot, allowedIds] of Object.entries(asset.requires ?? {})) {
    if (allowedIds && !allowedIds.includes(parts[slot as CharacterPartSlot])) return false;
  }

  return true;
}

/**
 * Resolve only registered, compatible WebP files. A partial base character is
 * rejected rather than rendering a broken or visibly incomplete composition.
 * Optional layers (outerwear, accessories, weapon, backdrop) can be absent.
 */
export function resolveCharacterRasterLayers(
  parts: CharacterParts,
  pose: CharacterRasterPose = "standing",
  manifest: CharacterRasterAssetManifest = CHARACTER_RASTER_ASSET_MANIFEST,
): CharacterRasterLayer[] {
  const layers = CHARACTER_RASTER_LAYER_ORDER.flatMap((slot, index) => {
    const assetId = parts[slot];
    const asset = manifest[slot]?.[assetId];
    if (!asset || !isCompatible(asset, parts, pose)) return [];

    return [{
      slot,
      assetId,
      src: asset.src ?? `${CHARACTER_RASTER_PACK.root}/${slot}/${assetId}.${CHARACTER_RASTER_PACK.format}`,
      order: index,
    }];
  });

  const hasCompleteBase = CHARACTER_RASTER_REQUIRED_SLOTS.every((slot) =>
    layers.some((layer) => layer.slot === slot),
  );

  return hasCompleteBase ? layers : [];
}

export const CHARACTER_RASTER_ASSET_REQUIREMENTS = {
  canvas: "640x800",
  format: "WebP with transparency; PNG is accepted only for source masters.",
  background: "Transparent except for the optional backdrop layer.",
  alignment: "All layers use the same origin and canvas; never trim to visible bounds.",
  naming: "{slot}/{stable-part-id}.webp",
  alpha: "Straight alpha with clean anti-aliased edges.",
  layerRules: [
    "The required base is build, face, eyes, hair and outfit.",
    "Outerwear, belt, headwear, accessories, weapons and backdrop are optional overlays.",
    "Garments must include their own silhouette and transparent cut-outs where the body should remain visible.",
    "Register compatibility constraints for body builds, poses and required garment combinations.",
    "Keep rear hair behind the face in the hair artwork; use a separate asset slot if a design needs independent rear/front hair.",
    "Do not bake another equipment slot, pose, lighting effect or backdrop into an interchangeable layer.",
  ],
} as const;
