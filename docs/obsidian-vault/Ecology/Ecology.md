---
type: system
id: "regional-ecology"
scope: "region-one"
basis_points: 10000
---

# Regional Ecology

The catalogue distinguishes herb knowledge, deterministic plant populations, fauna species definitions and encounter archetypes.

## Plant ecology
- [[Ecology/Herb Index]]
- [[Ecology/Herb Site Index]]
- [[Ecology/Plant Growth Rules]]

## Fauna
- [[Ecology/Fauna Index]]
- [[Economy/Willowbank Resources]]

## Current implementation
Plant spawn uses world seed, site ID and species ID. Growth depends on habitat, season, weather, soil fertility, moisture and sunlight. Each population stores stock, capacity, fixed-point growth remainder and last evaluated tick. Fauna growth uses seasonal factors, food, water quality, disturbance and carrying capacity.

## Integration boundary
Plant/fauna populations are not yet persisted in player saves. Season/weather input and actual foraging UI are not fully connected to these regional sites. Migration, disease, breeding cohorts, domestication and individual animal identities are not implemented. This ecology model is distinct from the NPC/monster actor simulation.
