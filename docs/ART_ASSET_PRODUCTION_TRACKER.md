# Atom art asset production tracker

This is the initial production set for the first playable visual pack. It is a 54-file starter inventory, not the complete long-term content catalogue.

**Status key:** `[ ]` not created · `[x]` created, reviewed and registered

## Production standards

| Asset family | Canvas | Format | Requirements |
|---|---:|---|---|
| Character layers | 640 × 800 | WebP, alpha | Identical canvas origin; transparent background; no trimming; isolated part only |
| World and scene artwork | 1600 × 900 | WebP | 16:9 composition; Chinese ink-painting / murim atmosphere; no UI text |
| Story covers | 900 × 1200 | WebP | 3:4 composition; strong readable focal subject; no embedded title text |
| Item icons | 512 × 512 | WebP, alpha | Centered silhouette; consistent lighting and scale; transparent background |

All art must be project-owned. Keep stable filenames and IDs once registered. Character Studio uses the complete character composition head-to-toe; compact portrait placements crop the same composition to belly-to-head. Do not create duplicate portrait assets for those two placements.

## 1. Character layers — 24 assets

All files go under `public/assets/characters/murim-ink-v1/{slot}/{asset-id}.webp`.

### Base anatomy and expressions — 8

- [ ] `build/build-trained.webp` — trained martial body, neutral standing pose
- [ ] `face/face-angular.webp` — angular jaw and cheek structure
- [ ] `eyes/eyes-sharp.webp` — focused martial gaze
- [ ] `expression/expression-composed.webp` — calm, controlled expression
- [ ] `expression/expression-determined.webp` — resolute expression
- [ ] `expression/expression-smirk.webp` — restrained confident smirk
- [ ] `hair/hair-topknot.webp` — traditional high topknot
- [ ] `hair/hair-long.webp` — long flowing hair

### Wardrobe — 6

- [ ] `outfit/outfit-ivory.webp` — ivory travel robes
- [ ] `outfit/outfit-charcoal.webp` — charcoal robes with muted trim
- [ ] `outfit/outfit-azure.webp` — deep azure sect robes
- [ ] `outerwear/outerwear-mantle.webp` — wandering shoulder mantle
- [ ] `outerwear/outerwear-cloak.webp` — long dark travel cloak
- [ ] `belt/belt-sash.webp` — tied cloth waist sash

### Hair details, accessories and weapons — 9

- [ ] `hair/hair-braid.webp` — practical warrior braid
- [ ] `headwear/headwear-pin.webp` — jade hairpin
- [ ] `headwear/headwear-hat.webp` — broad woven straw hat
- [ ] `accessory/accessory-jade.webp` — carved jade pendant
- [ ] `accessory/accessory-beads.webp` — dark prayer beads
- [ ] `accessory/accessory-silver.webp` — understated silver pendant
- [ ] `weapon/weapon-straight-sword.webp` — classic jian
- [ ] `weapon/weapon-spear.webp` — long spear
- [ ] `weapon/weapon-jade-sword.webp` — jade-fitted sword

### Portrait backdrop — 1

- [ ] `backdrop/backdrop-mist.webp` — layered mountain ridges and drifting ink mist

## 2. World and story artwork — 14 assets

All files go under `public/assets/scenes/murim-ink-v1/`.

### World overview — 1

- [ ] `world/jianghu-overview.webp` — expansive Jianghu landscape with distant sect peaks, river valleys and atmospheric ink wash

### Locations — 6

- [ ] `locations/river-town.webp` — riverside market town and timber bridges
- [ ] `locations/bamboo-forest.webp` — dense bamboo grove and mountain path
- [ ] `locations/mountain-sect.webp` — secluded martial sect on a high ridge
- [ ] `locations/abandoned-mine.webp` — abandoned mine entrance and weathered works
- [ ] `locations/hidden-grove.webp` — secluded grove with shrine stones
- [ ] `locations/mountain-pass.webp` — dramatic cliffside pass in mist

### Story covers — 3

- [ ] `stories/river-town-intrigue.webp` — merchant-guild mystery
- [ ] `stories/echoes-in-the-mine.webp` — abandoned-mine investigation
- [ ] `stories/hermit-of-the-hidden-grove.webp` — encounter with a reclusive cultivator

### Combat and cultivation — 4

- [ ] `combat/mountain-pass-duel.webp` — martial duel on a windswept pass
- [ ] `combat/bamboo-ambush.webp` — tense forest encounter
- [ ] `cultivation/mountain-meditation.webp` — solitary cultivation above the clouds
- [ ] `cultivation/inner-energy-chamber.webp` — quiet chamber for focused qi circulation

## 3. Game item icons — 16 assets

All files go under `public/assets/items/murim-ink-v1/{category}/{asset-id}.webp`.

### Weapons — 4

- [ ] `weapons/jian.webp` — straight sword
- [ ] `weapons/spear.webp` — spear
- [ ] `weapons/saber.webp` — curved saber
- [ ] `weapons/iron-fan.webp` — martial iron fan

### Armor and clothing — 3

- [ ] `armor/travel-robe.webp` — travel robe icon
- [ ] `armor/sect-vest.webp` — reinforced sect vest
- [ ] `armor/leather-bracers.webp` — leather forearm guards

### Herbs and materials — 4

- [ ] `materials/spirit-grass.webp` — spirit grass
- [ ] `materials/mountain-ginseng.webp` — mountain ginseng
- [ ] `materials/iron-ore.webp` — iron ore
- [ ] `materials/old-wood.webp` — aged hardwood

### Consumables — 3

- [ ] `consumables/healing-pill.webp` — healing pill
- [ ] `consumables/qi-pill.webp` — qi-restoration pill
- [ ] `consumables/antidote.webp` — antidote vial

### Special items — 2

- [ ] `special/jade-token.webp` — carved jade token
- [ ] `special/sealed-manual.webp` — sealed martial manual

## 4. Icon policy

**Generated UI icons: 0.** Navigation, actions and interface symbols use the existing MUI Icons package. Do not generate raster replacements for standard UI iconography.

## Completion and registration checklist

For each delivered asset:

1. Verify dimensions, format, transparency (where required), framing and visual consistency.
2. Confirm the file is stored at the exact stable path above.
3. Register character layers in `CHARACTER_RASTER_ASSET_MANIFEST`; register scene and item paths in their respective asset maps.
4. Add or update tests for registration and any compatibility rules.
5. Verify Character Studio full-body framing and compact belly-to-head crop where the asset is used.
6. Mark the checklist item complete only after review and successful CI.

**Initial target: 54 generated assets.** The list is deliberately a first pack; NPC portraits, additional body builds, further outfits, seasonal scenes and expanded item catalogues are future additions.
