# Deterministic World Simulation

The world simulation is a pure, deterministic reducer. It does not generate content and does not depend on AI.

## Event contract

Every accepted event has a unique ID, an authoritative monotonically increasing sequence, a world tick, an actor ID and a scope:

- `global`: shared across the entire Jianghu.
- `regional`: shared inside one region.
- `party`: visible to one party.
- `personal`: visible to one character.

The event ledger should assign sequence numbers on the authoritative server when online multiplayer is introduced. Local play can use the same reducer with a local sequence allocator.

## Supported event types

- `npc.killed`: permanently records an NPC death in its scope.
- `resource.harvested`: depletes a seeded resource node and applies deterministic regrowth before harvesting.
- `location.discovered`: records the first discoverer in the selected scope.
- `infrastructure.destroyed`: changes a bridge, gate or other structure to destroyed.
- `market.traded`: changes regional item stock; `quoteMarketPrice` derives a bounded scarcity price.
- `territory.captured`: records the faction controlling a regional territory.

## Projection rules

Campaigns read a projection in this precedence order:

1. Global
2. Regional
3. Party
4. Personal

More specific facts override less specific facts for the same entity. A personal discovery or party infrastructure change does not leak to other players. Global and regional events are visible to all matching audiences.

## Determinism and safety

- Duplicate event IDs are ignored.
- New events must have a sequence greater than the last applied sequence.
- Event batches are sorted by authoritative sequence before reduction.
- Invalid quantities, unknown resource nodes, insufficient stock and duplicate NPC deaths are rejected.
- Resource growth is calculated from elapsed world ticks, not wall-clock timers.
- Market prices are calculated from stock and target stock, with a bounded multiplier.

## Current boundary

This module implements the deterministic state-transition contract and unit tests. It is not yet connected to the local SQLite event ledger, a cloud database, online party services, a UI, or a live economy. Those integrations should use this reducer rather than inventing separate state rules.


## Village-first expansion and explicit authority chains

The smallest complete simulation unit is a village. Region 1 begins with Willowbank. The simulation expands only after the village loop is stable:

1. Village: households, persistent people, leadership, farms, herbs, wildlife, shops, trade, services, security and local threats.
2. Sub-district: multiple villages connected by roads, markets, officials, patrols and shared services.
3. District: magistrates, public works, larger markets, sect influence and coordinated security.
4. Province: governors, major sect territories, provincial taxation and military command.
5. Kingdom: sovereign government, ministries, national military, law, diplomacy and strategic factions.

A reusable village template creates a new independently identified instance. It copies authored structure and starting conditions, not mutable population, person IDs, resource state or event history. Each instance is deterministically varied by world seed and instance ID.

Civil government, sect organisation and military command are separate authority domains with validated parent chains. Martial power is represented independently through cultivation realm, combat and technique mastery, equipment and injury. Martial strength does not automatically confer office or command authority.

Settlement conditions are deterministic and may decline or recover. Corruption, excessive taxation, famine, disease, banditry, sect coercion or attacks, disasters and unsafe roads affect food security, safety, trust, prosperity and stability. Harvests, trade, fair leadership, relief and security support can improve conditions. These values are domain foundations; full persistence, player-facing controls and cross-settlement propagation remain integration work.


## Village fauna ecology

Willowbank uses a bounded fauna population model for mountain deer and river carp. Species definitions include suitable habitats, seasonal reproduction, minimum food and water conditions, disturbance tolerance and hunting sensitivity. Population updates use integer basis-point arithmetic and the shared deterministic world month. Unsuitable habitat, environmental disturbance and hunting pressure can reduce stocks; reproduction cannot exceed carrying capacity.

The current village slice is not yet a full animal simulation: migration between habitats, breeding cohorts, predator/prey relationships, disease, domestication, individual animal identities and player-facing hunting inventory remain future integration work.


## Village household economy

Willowbank now has a deterministic monthly economy projection for household wages, taxation, food requirements, relief distribution, rice purchases, remaining food stores and shortages. It uses integer currency and food units, validates policy bounds, and returns an immutable updated village projection with a monthly ledger. This is a domain foundation only: durable shop inventory, debt and credit, price discovery, employer labour demand, household-level NPC assignment, and SQLite event write-through remain open.
