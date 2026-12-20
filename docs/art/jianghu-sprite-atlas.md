# Jianghu character sprite atlas

## Source asset

- File: `public/assets/characters/jianghu-sprite-atlas.svg`
- Format: SVG 1.1, transparent background
- Canvas: 2048 × 1152
- Source: user-supplied sprite atlas
- Keep this original SVG as the master source. Do not flatten, recolor, redraw, or replace it when adding future character assets.

## Current preview crops

Coordinates are in the source SVG viewBox:

- Front full-body: `0 250 460 900`
- Head and expression studies: `0 0 1200 270`
- Entire atlas: `0 0 2048 1152`

The Character Studio exposes front full-body, head-study, and full-atlas views. PNG export rasterizes the selected SVG viewport at a high resolution; the source remains vector.

## Art direction for future assets

Match the supplied atlas:
- Korean manhwa / wuxia illustration language, not geometric vector mascots.
- Muted charcoal, warm ivory, smoke grey, and restrained oxblood accents.
- Painterly cel shading, expressive faces, clean silhouette separation, and readable costume folds.
- Keep each sprite on a transparent background with consistent scale and alignment.
- Preserve clear separation between head/expression studies, hair, torso/clothing, arms, lower body, accessories, and weapons.
- New sprite sheets should include front and rear full-body poses plus modular component variants, laid out on a documented coordinate grid.
- Maintain the same character identity, anatomy, costume language, and line weight across every variant.

## Compatibility

Existing saved character part IDs are preserved. The supplied atlas is used as the visual source in Character Studio and does not rewrite existing save data.
