# M3 — Gameplay / First Playable Implementation

**Status:** In progress  
**Base:** main at `43cc968d88a2fbc34aae18ff7434dd229cc99ac1`  
**Target application version:** `v0.4.0.0` (development build; only after M3 acceptance)

## Goal

Deliver a complete, repeatable, local-first Wuxia/Murim gameplay loop. The server and persisted game rules remain authoritative. No AI Game Master, generated dialogue, or per-day AI action quota is used.

## Vertical slice

1. Create or load a character.
2. Enter the persistent Central Plains world at Kaifeng.
3. Establish the character's persistent world presence and current location.
4. Inspect a location and interact with NPCs through contextual, state-aware dialogue choices.
5. Travel only across configured location connections; travel consumes world time and allows the independent NPC simulation to continue.
6. Accept and progress a quest whose objectives are advanced by actual player actions.
7. Gather available resources with bounded quantities and persistent node depletion.
8. Enter a persistent turn-based encounter; initiative, actions, attacks, damage, conditions, and enemy defeat are resolved by the existing rules/dice engine.
9. Buy and sell items against the persistent market, equip them, and craft at least one recipe using gathered materials.
10. Save, close, relaunch, and resume the same character/world state.

## Delivery slices

### M3.1 — Player agency and exploration
- Player world presence keyed by character and world.
- Initial spawn at Kaifeng; explicit location connections and validated travel.
- Location inspection and contextual NPC interaction.
- Dialogue choices are authored, parameterized data; conditions and effects are validated server-side.
- Gathering consumes resource-node stock, adds materials to inventory, and records a world event.
- Every player action advances the world clock by a defined duration and leaves NPC simulation independent.

Acceptance: travel cannot reach disconnected locations; gathering cannot exceed available stock or inventory bounds; interaction effects are persistent and deterministic; invalid actions do not partially mutate state.

### M3.2 — Quest lifecycle
- Versioned quest definitions with prerequisites, objective types, and reward definitions.
- Persistent accepted/active/completed/failed state per character.
- Objectives advance from actual world actions/events, not UI-only counters.
- Rewards are idempotent and transactionally applied.

Acceptance: quest state survives restart; repeated event delivery cannot duplicate progress or rewards; failure/completion conditions are test-covered.

### M3.3 — Turn-based encounters
- Persistent encounter, participants, initiative order, active turn, and encounter state.
- Player and enemy turns with action economy, attacks, damage, conditions, and victory/defeat.
- Existing combat/dice engine remains the authority; no parallel damage formula in UI.
- Encounter rewards and quest progress are idempotent.

Acceptance: full encounter can be completed, interrupted by restart, and resumed; invalid/out-of-turn actions are rejected; combat results and rolls are persisted.

### M3.4 — Economy and professions
- Resource/item catalog entries for gathered and crafted materials.
- Persistent shop transactions with stock, prices, currency, and inventory updates in one transaction.
- Versioned recipes and craft actions that consume inputs and produce outputs atomically.
- Equipment remains connected to the existing character rules.

Acceptance: no negative stock/currency, no duplicate item grants, no free crafting, and no partial transaction on failure.

### M3.5 — First playable acceptance
- MUI v9 gameplay workspace for location, travel, dialogue, quests, gathering, combat, inventory, shops, and crafting.
- Complete Playwright vertical-slice test and database integration tests.
- Local Windows installer smoke test remains green.
- Save/relaunch/resume test verifies world continuity.

## Current implementation status — 2026-12-28

- **M3.1 exploration:** implemented and merged through PR #13 as `d7de4b3b23ed5468b4aeec21c853eb715e27d43a`. The first playable loop supports character presence, travel, contextual dialogue, gathering, a versioned gather quest, rewards, and persistent inventory/world state.
- **M3.2 quest lifecycle:** active implementation on `feat/m3-quest-combat-integration`. Quest definitions are versioned and support gather, defeat, and craft objectives; prerequisites; transactional rewards; deadline-based failure; and restart after failure. Gather, combat victory, and crafting events advance matching objectives in the same transaction as their player action.
- **M3.2 remaining:** complete browser/installer acceptance and review restart/reward behavior across all objective types.
- **M3.3 combat foundation:** merged through PR #14 as `b44b7cad67ea0ef66d18faea68a396f1a6c792a8`. Migration `0010_m3_persistent_encounters.sql` adds persistent encounter and event records. Initiative, player/enemy turns, weapon attacks, damage, HP changes, dice rolls, combat history, defeat/unconsciousness, victory rewards, and the MUI encounter panel are implemented.
- **M3.3 combat integration:** active implementation on `feat/m3-quest-combat-integration`. Timed character conditions now decrement after the enemy response and expire before the next player turn; defeating the Bamboo Grove bandit advances its dependent quest and grants the quest reward atomically.
- **M3.3 remaining:** full acceptance for condition edge cases and encounter/quest persistence.
- **M3.4 economy/crafting core:** implemented and merged through PR #16 as `3f3a15c352cfcec79f9f882e7492a60f66c0e7bf`. Migrations `0011_m3_economy_events.sql` and `0012_m3_equipment_market_stock.sql` add idempotent transaction history and starter equipment stock for existing saves. Buy/sell actions update currency, inventory, stock, and supply/demand prices atomically; versioned recipes craft Medicinal Salve and Iron Ingot while advancing world time. The MUI v9 market/crafting panel is integrated into the gameplay workspace. Integration and browser acceptance passed.
- **M3.4 remaining:** additional profession content can follow the core slice; full M3 acceptance remains outstanding. M3.5 final acceptance remains outstanding.

## Engineering constraints

- Next.js App Router, React, TypeScript, MUI v9 only; do not downgrade MUI.
- SQLite/Drizzle with additive migrations and pre-migration backups.
- Server-side Zod validation, transactional writes, bounded input, and idempotent event/reward handling.
- Pure rules logic remains separate from persistence and UI.
- No AI Game Master, AI-generated NPC dialogue, or external runtime dependency.
- Keep existing M0–M2 behavior and saves backward-compatible.
- Update `RULES_TRACEABILITY.md`, changelog, branch register, and version policy as each slice lands.
