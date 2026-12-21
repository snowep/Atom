# Atom Core Pixel-Art Lock

Status: canonical visual references selected; binary artwork upload is pending.

This document locks the two initial visual anchors. It does not create character lore, a name, a clan, an occupation, a cultivation rank, a history, or any other in-world identity.

## 1. Player-character visual identity

Canonical source: `public/assets/artwork/core/player-character-reference.webp`

Source image: the first standalone full-body pixel-art swordsman generated for this artwork task. Preserve the source artwork as the master reference. Do not substitute the character shown in later promotional/contact-sheet generations; those sheets are not authoritative for identity.

### Locked visible characteristics

- Full-body, forward-facing male wuxia swordsman.
- Pale, warm skin; narrow angular face; dark, sharp eyes.
- Long black hair gathered into a high topknot, with loose strands and trailing hair/ribbons.
- Layered ivory crossed-collar inner robes.
- Dark charcoal / blue-black outer robe with broad layered sleeves and long, flowing coat panels.
- Muted teal waist sash and hanging fabric.
- Dark forearm wraps/bracers.
- Dark loose trousers, wrapped lower legs and dark boots.
- A sheathed straight sword carried at the waist.

These are visual observations from the canonical image, not new character biography.

### Generation lock

For every future generation that depicts this same character:

1. Use the canonical source image as the primary image reference.
2. Preserve the same face, apparent age, skin tone, eye shape, hairstyle, topknot, body proportions, robe silhouette, garment colors, sash, bracers, trousers, boots and sword placement.
3. Preserve the same pixel-art rendering language, palette, shading density and level of detail.
4. Do not redesign, reinterpret, beautify, age, gender-swap, recolor, add/remove clothing, add accessories, change weapons, or introduce identifying marks.
5. Do not invent a name, clan, sect, occupation, rank, backstory or personality.
6. A requested pose or expression may change only the pose/expression. All other visible characteristics remain locked.
7. If a requested change would alter a locked characteristic, stop and request explicit approval rather than silently changing the design.

### Not yet approved as separate production assets

The reference does not establish independently editable body, face, hair, clothing or weapon layers. Do not fabricate separated parts by tracing or inventing unseen details. The existing raster compositor must remain dormant until genuine, aligned layers are produced and reviewed.

## 2. Environment visual reference

Canonical source: `public/assets/artwork/core/mountain-sect-environment-reference.webp`

This is the cropped scenic panel from the generated mountain-sect showcase. It is an environment-style reference only.

- Layered Chinese mountain peaks and mist.
- Traditional multi-tier temple architecture.
- Stone stairways, bridge, courtyard and ornamental gate.
- Muted blue-grey atmosphere with restrained warm architectural accents and blossom color.

Do not assign this environment to Willowbank or any existing in-game location without a separate content decision. Do not infer a sect name, geography, map layout, history or faction from the artwork.

## 3. Asset handling

- Keep both masters under version control; do not overwrite them with later generations.
- Keep source proportions. Do not stretch artwork to fit a canvas.
- Any crops, resized previews, sprite sheets or derivatives must be reproducible from the master and must not modify the canonical design.
- Record each derivative's source path and transformation.
- A new character or materially different costume requires a separate approved reference and a separate identity lock.

## 4. Current implementation boundary

These are artwork references, not yet runtime-ready modular sprites. Do not register them in `CHARACTER_RASTER_ASSET_MANIFEST` as interchangeable layers. The existing compositor requires a complete, aligned base set (`build`, `face`, `eyes`, `hair`, `outfit`) and must not emit broken or partial compositions.
