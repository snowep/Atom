# Character artwork integration

Atom supports two project-owned character rendering paths. Registered transparent WebP layers are composed when a complete compatible pack exists. When no complete raster pack is registered, Character Studio and character creation use the TypeScript Canvas pixel-art painter.

## Modular Canvas character art

The native pixel painter lives in:

- `src/jianghu/pixel/pixelCharacterAssets.ts`: layered character construction, authored palettes, expression variants and six reusable poses.
- `src/components/PixelCharacterCanvas.tsx`: Canvas renderer for the character portrait surface.
- `src/components/CharacterImageSlot.tsx`: shared renderer that prefers a complete compatible WebP pack and otherwise draws the procedural pixel character.

The Canvas character uses separately selected parts for:

- Body build and facial structure.
- Eyes, hair style and expression.
- Inner robes, outerwear and waist sash.
- Headwear, accessories and weapon.
- Backdrop and pose.

The painter draws from reusable pixel clusters and a controlled palette. It does not fetch images, use third-party art, or alter saved game state. Part IDs remain the existing stable IDs from `src/jianghu/character-assets.ts`.

## Layered WebP character packs

Transparent, independently replaceable WebP layers remain supported. The compositor is implemented in:

- `src/jianghu/character-raster-assets.ts`: pack contract, asset manifest, compatibility rules and deterministic layer ordering.
- `src/components/CharacterRasterStack.tsx`: transparent image-layer renderer.

### Asset specifications

| Property | Requirement |
|---|---|
| Canvas | 640 × 800 pixels |
| Format | WebP with alpha transparency |
| Origin | Identical canvas origin for every layer |
| Naming | `{slot}/{stable-part-id}.webp` |
| Base layers | Body build, face, eyes, hair and inner outfit |
| Optional layers | Backdrop, outerwear, belt, headwear, accessories and weapon |
| Pose variants | Standing, combat, sitting and meditation |

Never crop individual layers to their visible bounds. Keep the full canvas so interchangeable parts remain aligned. Use straight alpha and clean anti-aliased edges.

## Registering raster artwork

1. Add files under `public/assets/characters/murim-ink-v1/{slot}/`.
2. Register each exact asset ID in `CHARACTER_RASTER_ASSET_MANIFEST` in `src/jianghu/character-raster-assets.ts`.
3. Add compatibility metadata where needed:
   - `compatibleBuilds` prevents garments clipping on unsupported body proportions.
   - `compatiblePoses` prevents a standing-only garment from appearing in a combat or seated pose.
   - `requires` restricts combinations, such as a mantle designed only for a particular inner robe.
4. Add tests for each new base set and important compatibility rule.

The compositor will not render a partial base character. It requires body build, face, eyes, hair and inner outfit assets. Optional equipment layers are added only when the selected asset is registered and compatible. Missing or failed images fall back to Canvas pixel art or a supplied flattened portrait.

## Scene, map, environment and item artwork

The other TypeScript Canvas asset modules are:

- `src/jianghu/pixel/pixelLandscapeAssets.ts`: the ten regional landscapes and their layered characters, architecture, creatures and props.
- `src/jianghu/pixel/pixelMapAssets.ts`: the illustrated regional atlas and canonical destination coordinates.
- `src/jianghu/pixel/pixelEnvironmentAssets.ts`: reusable buildings, gates, bridges, lanterns, trees, banners and racks.
- `src/jianghu/pixel/pixelEntityAssets.ts`: reusable creatures and world props.
- `src/jianghu/pixel/pixelItemAssets.ts`: inventory and equipment sprites.
- `src/jianghu/pixel/pixelBrandAssets.ts`: the Jianghu application emblem.

Keep pixel-art Canvas renderers (characters, map markers, items and environment sprites) on native crisp edges with image smoothing disabled. The ink-wash landscape painter deliberately enables smoothing for its layered atmospheric ridges and mist. Keep location availability and travel rules in the world graph; the map artwork is visual presentation only.

## Customization and save compatibility

The save stores stable part IDs, not image data or generated composites. Changing a wearable updates only that slot's resolved artwork; the other selected layers remain unchanged. Existing appearance IDs and local saves remain backward compatible.

## Artwork quality rules

- Keep anatomy, facial features, garments, equipment and scenery in separate code-drawn layers where possible.
- Clothing layers must preserve the base silhouette and should not bake unrelated equipment, poses or backdrops into another slot.
- Use consistent light direction, authored palettes, readable silhouettes and restrained highlights.
- Keep all artwork project-owned. Third-party art requires explicit redistribution permission.

## Release version compatibility

Atom's application updater reads the four-part `atomVersion` from `package.json`; package managers continue to use the strict three-part `version`. For example, the v0.3.0.1 feature release pairs package `0.3.0` with application `0.3.0.1`. Keep both values aligned when cutting a release. The updater accepts three-part historical versions and all four-part application versions, including a zero patch component.
