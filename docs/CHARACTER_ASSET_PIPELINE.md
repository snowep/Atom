# Character Asset System

Atom's character appearance is built from independent, data-driven parts. The current character renderer composites project-authored SVG layers in the browser; Canvas 2D is used only for high-resolution PNG export. It does not use AI image generation or a remote image service.

## Modular slots

The first character pack exposes twelve independently selectable slots:

- Body build
- Face
- Eyes
- Hair
- Inner robes
- Outer layer
- Waist / belt
- Headwear
- Accessories
- Weapon
- Portrait backdrop
- Expression

The slot definitions and available variants live in `src/jianghu/character-assets.ts`. The SVG layer registry lives in `src/jianghu/character-svg-assets.ts`, and the compositor lives in `src/components/CharacterAssetCanvas.tsx`. The editor and save integration live in `src/components/CharacterStudio.tsx`.

## Adding a variant

1. Add a definition to the `definitions` array in `character-assets.ts`.
2. Use a unique ID and the correct slot.
3. Supply a display name, short description, base color and accent color.
4. Add any specialized drawing branch to `drawPortrait` in `CharacterAssetCanvas.tsx` when the part needs geometry beyond the slot's existing behavior.
5. Add or update an engine test for the new ID and save restoration.

The catalog drives the editor automatically. Unknown or mismatched IDs are rejected during save restoration.

## Persistence and compatibility

The modular parts are stored in `save.appearance.parts`. Existing v1–v14 saves remain valid. Saves without the new `parts` object receive the default modular appearance during restoration; unknown part IDs are replaced with the relevant slot default. The save version does not need to change because this is an additive, backward-compatible appearance field.

Character parts are cosmetic and do not modify combat attributes, equipment statistics or progression.

## Future raster asset packs

The renderer is isolated from the editor and save model so hand-painted transparent WebP/PNG layers can replace individual procedural layers without changing the customization UI or save format. A future pack should include a manifest with:

- Pack ID, author, version and explicit license.
- Transparent layer images with a consistent 640 × 800 canvas.
- Stable slot IDs and layer order.
- Anchor/offset metadata for hair, headwear, accessories and weapons.
- Attribution and redistribution requirements.

Do not add third-party artwork until its license explicitly permits redistribution in Atom. The current procedural painter is a working foundation, not a claim that the final hand-painted Murim art pack is complete.

## Layered 2D raster pack (selected direction)

The selected production-art direction is **layered 2D artwork**. The editor/save model remains unchanged: stable part IDs select transparent art layers, and the renderer composites those layers back-to-front.

- Pack contract and path resolver: `src/jianghu/character-raster-assets.ts`.
- Pack root: `public/assets/characters/murim-ink-v1/`.
- Canvas: 640 × 800 for every layer; transparent WebP is the default.
- File convention: `{slot}/{stable-part-id}.webp`.
- Layer order: backdrop, body build, outerwear, inner robes, belt, face, eyes, hair, headwear, accessories, weapon, expression.
- Every selected layer must exist before the raster composite replaces the procedural portrait. If any file is missing or fails to load, the procedural renderer stays visible; partial composites are never shown.
- No new runtime dependency is required. The browser's native image decoder and Canvas 2D compositor are used.

The repository currently contains the pack contract and loader, not finished hand-painted image files. Add only project-owned or explicitly redistributable artwork. The artwork can be authored externally and committed as ordinary WebP/PNG files; the application does not depend on AI generation.

## Code-generated raster art (selected prototype)

The first non-AI art workflow uses the browser's native Canvas 2D API. No image-generation service, SVG character asset, external art pack, or runtime drawing dependency is required.

- The current deterministic painter produces a 640 × 800 raster portrait from the selected modular appearance data.
- Character Studio now exposes **Export generated PNG**, which downloads the rendered portrait at its native resolution.
- Part selections remain data-driven and persist in the save. Exporting a portrait does not alter game state.
- This is an initial procedural-art prototype, not a finished hand-painted manhwa asset collection. Its current output still uses stylized geometric brushwork; future iterations can improve each part's silhouette, anatomy, fabric folds, hair strands, ink texture and environmental detail while keeping the same slot IDs.
- The raster pack loader remains available for replacing procedural output with authored transparent layers later.

## Project-authored SVG manhwa pack

A first modular SVG character pack is now present at `public/assets/characters/murim-manwha-v1/`.

- All parts use a shared transparent 640 × 800 viewBox.
- The initial set includes a trained body, ivory robe, charcoal mantle, oxblood sash, angular face, sharp eyes, topknot, jade pin and pendant, straight jian, mist backdrop, and three expression overlays.
- Layer registry and ordering: `src/jianghu/character-svg-assets.ts`.
- Runtime composition and high-resolution PNG export: `src/components/CharacterAssetCanvas.tsx`.
- The full-body studio view and head-to-belly in-game portrait use the same aligned layers.
- Existing save IDs remain unchanged. Options without dedicated artwork currently resolve to the nearest included base artwork; they do not yet represent unique visual variants.
- The original user-supplied atlas and its extracted source crops remain preserved.

This is the first code-authored visual pass for review. It is not a substitute for final hand-illustrated production art; additional hair, face, clothing, body-build, and weapon variants can be added as independent SVGs without changing save data.
