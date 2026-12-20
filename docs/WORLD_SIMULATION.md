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
