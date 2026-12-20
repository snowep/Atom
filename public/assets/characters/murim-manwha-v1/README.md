# Murim Manhwa SVG Character Pack v1

Project-authored, transparent SVG layers on a shared **640 × 800** coordinate system.

## Included artwork
- Mountain-mist ink-wash backdrop
- Trained body base
- Ivory inner robe
- Charcoal wandering mantle
- Oxblood waist sash
- Angular face
- Sharp eyes
- High topknot hair
- Jade hairpin
- Jade pendant
- Straight jian
- Three expression overlays: composed, determined, smirk

## Layer order
backdrop → build → outfit → outerwear → belt → face → eyes → hair → headwear → accessory → weapon → expression.

Each layer is independently replaceable. All SVGs retain the same viewBox and transparent canvas; do not crop visible bounds. Existing save IDs remain unchanged.

## Art notes
The pack uses controlled cel gradients, varied ink contours, shadow masses, fabric-fold strokes, and muted murim colors. It is an original code-authored SVG prototype, not traced or copied from the user-supplied atlas. The original atlas remains preserved separately.

## Integration
The app resolves selected stable part IDs to SVG URLs through the character SVG asset registry. Character Studio renders a full-body composition; in-game portraits use a head-to-belly crop. PNG export composites the same ordered SVG layers at 1280 × 1600.
