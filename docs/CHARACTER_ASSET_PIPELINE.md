# Character Asset System

Atom's character appearance is built from independent, data-driven parts. The current renderer is a deterministic Canvas 2D painter; it does not use SVG avatars, AI image generation, or a remote image service.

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

The slot definitions and available variants live in `src/jianghu/character-assets.ts`. The painter lives in `src/components/CharacterAssetCanvas.tsx`. The editor and save integration live in `src/components/CharacterStudio.tsx`.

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
