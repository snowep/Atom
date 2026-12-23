# Jianghu UI and illustration color tokens

The dark interface palette is semantic: MUI surfaces, text, accents, dividers and focus states use the base `--atom-*` tokens in `src/app/globals.css`. Reusable presentation treatments for the illustrated Jianghu world are documented below.

## Shared surface tokens

| Token | Purpose |
|---|---|
| `--atom-art-ink` | Base ink-dark illustration frame |
| `--atom-art-deep`, `--atom-art-mid` | Character and artwork frame surfaces |
| `--atom-art-paper` | Warm parchment text/highlight |
| `--atom-art-outline` | Subtle warm illustration frame edge |
| `--atom-art-character-glow`, `--atom-art-character-frame` | Character portrait framing and halo |

## Map and route tokens

| Token | Purpose |
|---|---|
| `--atom-art-atlas-glow` | Warm illumination behind the parchment atlas |
| `--atom-art-atlas-overlay` | Dark overlay above the map canvas and beneath controls |
| `--atom-art-world-map-background` | Mountain-green map surface used by the world scene |
| `--atom-art-map-raised`, `--atom-art-map-mid`, `--atom-art-map-deep` | Semantic layers for map surfaces |
| `--atom-art-route` | Primary dashed route highlight |
| `--atom-art-route-muted` | Muted route highlight |
| `--atom-art-world-route-muted` | Subtle route used in the compact Dungeon Master map |
| `--atom-art-route-shadow` | Route contrast shadow |
| `--atom-art-marker-surface` | Dark surface for location-marker buttons |

## Scene and status tokens

| Token | Purpose |
|---|---|
| `--atom-art-landscape-vignette` | Landscape title contrast overlay |
| `--atom-art-quest-border`, `--atom-art-quest-surface` | Tracked quest card treatment |
| `--atom-art-actions-border` | World action panel border |

## Usage rules

- Use MUI semantic colors (`primary.main`, `text.primary`, `background.paper`, `divider`, and status colors) for ordinary interface controls and text.
- Use these named CSS variables for repeated Jianghu presentation treatments in React components. Do not restate the same radial gradients, route colors or portrait frame colors in component files.
- The TypeScript Canvas painters contain authored per-asset palettes for mountains, characters, props and sprites. Those colors are artwork data, not interactive UI theme values; keep them documented with their painter module and do not globally recolor them through UI tokens.
- Preserve text contrast and focus visibility when changing either token group.
