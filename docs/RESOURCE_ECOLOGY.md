# Regional Plant Ecology

The ecology module models herb populations as deterministic regional resources. It is intentionally independent of wall-clock time and can be evaluated lazily when a player visits, harvests or inspects a site.

## Species and environment

Each species defines suitable habitats, seasonal growth factors, weather growth factors, minimum soil fertility, moisture and sunlight ranges, and a base growth rate.

A site supplies its habitat, current season/weather and environmental quality values (0–100). An unsuitable habitat or zero growth factor stops growth without deleting the population.

## Population state

Each plant population stores:
- Current stock and carrying capacity.
- A fixed-point growth remainder (basis points).
- The last world tick at which growth was evaluated.

Growth uses integer fixed-point arithmetic. Advancing directly to tick 100 produces the same result as advancing through smaller intervals to tick 100 under the same environment. Population stock never exceeds carrying capacity, and excess growth is not banked while full.

## Seeded hidden herb sites

A site can define its species, spawn rarity in basis points, initial stock range and carrying capacity. A stable hash of the world seed, site ID and species ID determines whether the plant population exists and its initial stock. The same world seed and site definition always produce the same result; no runtime random number generator is used. A zero rarity never spawns, while 10000 basis points always spawns when the habitat is suitable.

This can support rare herbs in caves, cliffs, wetlands or other specific locations. The module does not yet place sites on the map or reveal them through exploration; those systems must call the generator using authoritative world seed data.

## Harvesting

Harvesting validates a positive integer quantity and rejects attempts to collect more than the current stock. It does not alter the population's growth clock.

## Current boundary

This module provides species/environment rules and deterministic population calculations. It is not yet connected to the world event reducer, actual map locations, player-owned gardens, seasonal calendar advancement or the inventory UI. Those integrations should reuse these functions rather than duplicate growth logic.
