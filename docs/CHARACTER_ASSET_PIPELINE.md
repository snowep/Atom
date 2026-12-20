# Character artwork integration

Atom uses static image assets for character artwork. The active character renderer does not use SVG artwork, vector compositing or a procedural Canvas painter.

## Layered WebP character packs

Character customization is rendered from transparent, independently replaceable WebP layers. The compositor is implemented in:

- `src/jianghu/character-raster-assets.ts`: pack contract, asset manifest, compatibility rules and deterministic layer ordering.
- `src/components/CharacterRasterStack.tsx`: transparent image-layer renderer.
- `src/components/CharacterImageSlot.tsx`: shared renderer for Character Studio and compact character portraits.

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

Never crop individual layers to their visible bounds. Keep the full canvas so that interchangeable parts stay aligned. Use straight alpha and clean anti-aliased edges.

## Registering artwork

1. Add files under `public/assets/characters/murim-ink-v1/{slot}/`.
2. Register each exact asset ID in `CHARACTER_RASTER_ASSET_MANIFEST` in `src/jianghu/character-raster-assets.ts`.
3. Add compatibility metadata where needed:
   - `compatibleBuilds` prevents garments clipping on unsupported body proportions.
   - `compatiblePoses` prevents a standing-only garment from appearing in a combat or seated pose.
   - `requires` restricts combinations, such as a mantle designed only for a particular inner robe.
4. Add tests for each new base set and important compatibility rule.

The compositor will not render a partial base character. It requires body build, face, eyes, hair and inner outfit assets. Optional equipment layers are added only when the selected asset is registered and compatible. Missing or failed images fall back to the existing artwork slot or supplied flattened portrait.

## Customization and save compatibility

The save stores stable part IDs, not image data or generated composites. Changing a wearable updates only that slot's resolved image path; the other selected layers remain unchanged. Existing appearance IDs and local saves remain backward compatible.

## Pose and portrait presentation

- Character Studio uses the full 640 × 800 composition with `contain` and bottom alignment.
- Compact character placements use the same composition with a top-aligned half-body crop.
- Pose-specific artwork is registered against its supported pose. Clothing that cannot be reused across poses must have a separate compatible asset.

## Asset quality rules

- Keep anatomy, facial features, garments, equipment and scenery in separate layers.
- Clothing layers must include their own silhouette and transparent cut-outs where underlying parts should remain visible.
- Do not bake another equipment slot, pose, lighting effect or backdrop into an interchangeable layer.
- Rear hair can be included in the hair artwork initially; split rear/front hair into separate slots when a design needs independent layering.
- Use project-owned artwork. Third-party art requires explicit redistribution permission.

## Scene artwork

Place scene images under `public/assets/scenes/` and register their paths in `JianghuArtwork.tsx`. Scene artwork remains static WebP, PNG or JPEG.

## Archived source files

Previously uploaded SVG source artwork may remain in the repository as reference material, but it is not loaded or rendered by the application. Do not add new SVG-based character art or restore the previous SVG compositor.
