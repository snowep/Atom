---
type: system
id: "plant-growth-rules"
---
# Plant Growth Rules

- Habitat must be suitable for the species.
- Soil fertility must meet the species minimum.
- Moisture and sunlight must remain inside viable ranges.
- Seasonal and weather multipliers must be greater than zero.
- Fixed-point arithmetic uses 10,000 basis points = 100%.
- Each population stores stock, carrying capacity, growth remainder and last evaluated world tick.
- Stock never exceeds capacity. Growth beyond capacity is not banked while full.
- Stable hash of world seed + site ID + species ID controls spawn and initial stock.
- 0 basis points never spawns; 10,000 always spawns when habitat is suitable.

Sources: `src/jianghu/resource-ecology.ts`.
