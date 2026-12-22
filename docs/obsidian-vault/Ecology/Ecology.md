---
type: system
id: "regional-ecology"
basis_points: 10000
scope: "region-one"
---
# Regional Ecology

The ecology catalogue separates species knowledge from actual regional populations. A Codex entry does not guarantee a spawned population at a site.

## Plant ecology
- [[Ecology/Herb Index]]
- [[Ecology/Herb Site Index]]
- [[Ecology/Plant Growth Rules]]

## Fauna ecology
- [[Ecology/Fauna Index]]
- [[Economy/Willowbank Resources]]

## Current model
Plant sites use world seed, site ID, species ID and environment to determine spawn and initial stock. Growth uses habitat, season, weather, fertility, moisture and sunlight. Populations have stock, capacity, fixed-point growth remainder and last evaluated tick. Harvest validates integer quantity and available stock. Fauna populations use seasonal growth, food, water quality, disturbance and capacity.

## Integration boundary
Plant/fauna populations are not yet persisted in the player save, and regional seasonal environment and actual harvest UI are not fully connected. Migration, breeding cohorts, disease, domestication and individual animal identities remain unimplemented. The living-world NPC/monster actor simulation is separate from this ecology site/population model.
