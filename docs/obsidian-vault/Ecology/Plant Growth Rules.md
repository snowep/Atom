---
type: system
id: "plant-growth-rules"

---

# Plant Growth Rules

- Suitable habitat is required.
- Soil fertility must meet the species minimum.
- Moisture and sunlight must be within viable ranges.
- Seasonal and weather multipliers must be positive.
- Fixed-point arithmetic uses 10,000 basis points = 100%.
- Each population stores stock, capacity, growth remainder and last evaluated world tick.
- Stock never exceeds capacity; excess growth is not banked while full.
- A stable hash of world seed + site ID + species ID selects spawn and initial stock.
- 0 basis points never spawns; 10,000 always spawns when habitat is suitable.

Source: `src/jianghu/resource-ecology.ts`.
