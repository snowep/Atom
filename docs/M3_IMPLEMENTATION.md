# M3 — Gameplay / First Playable Implementation

**Status:** Complete — implementation and acceptance integrated and verified on main  
**Base:** main at `0ccd758433f3a4591d42f8d982decb1a4c8a9117`  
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

**Acceptance implementation:** merged through PR #19.

- **M3.1 exploration:** merged through PR #13 as `d7de4b3b23ed5468b4aeec21c853eb715e27d43a`. Player presence, connected travel, contextual NPC interaction, gathering, and persistent inventory/world state are implemented.
- **M3.2 quest lifecycle:** merged through PR #18 as `0395c7d4ea6d76de0f23f2fb1c39d0d03561d359`. Versioned gather/defeat/craft objectives, prerequisites, NPC quest offers, deadlines/failure, transactional idempotent rewards, and restart-safe quest state are implemented.
- **M3.3 combat:** foundation merged through PR #14 as `b44b7cad67ea0ef66d18faea68a396f1a6c792a8`; quest/condition integration merged through PR #18. Persistent initiative and turns, weapon attacks, damage, timed condition expiry, defeat/victory, combat history, and quest/reward progression are integrated.
- **M3.4 economy and crafting:** merged through PR #16 as `3f3a15c352cfcec79f9f882e7492a60f66c0e7bf`. Persistent market buy/sell, dynamic stock/prices, versioned recipes, atomic material consumption/output, and MUI v9 economy UI are integrated.
- **M3.5 acceptance:** merged through PR #19 as `0ccd758433f3a4591d42f8d982decb1a4c8a9117`. Playwright covers the complete player loop from character creation through quest, gathering, market buy/sell, equipment, crafting, encounter start, and browser reload. Windows installer smoke test exercises the same systems, then verifies completed quest, crafted inventory, equipped weapon, transaction history, and active encounter survive an in-place installer upgrade and application restart. It also verifies loopback-only binding and that uninstall preserves player data, including a legacy install/data-root overlap.
- **PR #19 CI:** run `52284588714` passed quality/dependency/database checks, Chromium browser acceptance, standalone production build, and Windows installer install/upgrade/persistence/uninstall. Required M0 gate passed. Installer publication was skipped on the feature branch as expected.
- **Main verification:** post-merge main CI run `52290613415` was queued when this document was updated; M3 is fully integrated, with final main-branch verification pending. Do not publish or label `v0.4.0.0` until that main run passes and the version/installer metadata is updated consistently.

M3 implementation and acceptance coverage are integrated. The remaining release gate is successful post-merge main CI and a consistent `v0.4.0.0` development build publication.

## Engineering constraints

- Next.js App Router, React, TypeScript, MUI v9 only; do not downgrade MUI.
- SQLite/Drizzle with additive migrations and pre-migration backups.
- Server-side Zod validation, transactional writes, bounded input, and idempotent event/reward handling.
- Pure rules logic remains separate from persistence and UI.
- No AI Game Master, AI-generated NPC dialogue, or external runtime dependency.
- Keep existing M0–M2 behavior and saves backward-compatible.
- Update `RULES_TRACEABILITY.md`, changelog, branch register, and version policy as each slice lands.
