# Jianghu sprite extraction manifest

Master source: `../jianghu-sprite-atlas.svg` (preserved unchanged; 2048 × 1152, transparent SVG).

## Extracted files

| File | Source viewBox | Included vector paths | Purpose |
|---|---:|---:|---|
| `body/front-full-body.svg` | `90 0 270 1152` | 395 | Full-body character crop |
| `expressions/head-expression-studies.svg` | `0 0 1200 270` | 352 | Head/expression study strip |

Each extracted SVG includes only paths whose calculated geometry bounds intersect its documented crop, plus the source gradient definitions. The crop viewBox preserves the original coordinates and transparency.

## Remaining separation work

The source atlas does not label individual head studies, faces, hair pieces, clothing layers, accessories, or weapons. The head/expression region is therefore retained as one grouped study sheet rather than inventing individual sprite boundaries. The original atlas remains the authoritative source until those internal boundaries can be identified reliably.
