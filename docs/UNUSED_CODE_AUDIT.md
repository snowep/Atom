# Atom TypeScript usage audit

**Audit date:** 2026-12-23  
**Baseline:** `main` at `a6dc16b726e75f9c0bc71bc9c8e2fbe386b53fbd`

## Confirmed dead code removed

| Removed | Evidence | Replacement or live owner |
|---|---|---|
| `src/components/QuestJournal.tsx` | No imports from application entry points or components; duplicate journal surface is not mounted. | `QuestBoard` and `ChronicleView` are the live navigation surfaces. |
| `src/components/GitHubUpdateNotifier.tsx` | No imports from the app shell, route or providers; its text describes a paused prototype branch rather than the current updater. | No replacement needed. |
| `paintPixelCharacterPortrait()` | Export had no production or test call site and only forwarded to `paintPixelCharacter()`. | Call the main painter with an explicit standing pose and backdrop. |

## Retained staged foundations

These modules are not reachable from the current player flow in every case, but they are retained because their contracts and tests support approved implementation work.

| Foundation | Current boundary | Tracked integration |
|---|---|---|
| `quest-conditions.ts`, `quest-graph-validation.ts` | Deterministic condition evaluation and static graph validation are tested; authored runtime transitions still need integration. | Issue #69 |
| `character-lifecycle.ts`, `succession-quests.ts` | Calendar, persisted birth tick, derived age and once-only life-stage Chronicle events are integrated; sickness, natural death and successor projections remain staged. | Issues #65–#67 |
| `path-mastery.ts`, `player-content.ts` | Mastery and qualification foundations exist; not every mastery/unlock reward is persisted from gameplay actions. | Issues #68 and #114 |
| `npc-learning.ts`, `npc-society.ts` | Actively imported by the engine for NPC learning state, canonical population and family links. | Issues #109 and #114 |
| `resource-ecology.ts`, `fauna-ecology.ts`, `village-simulation.ts`, `village-economy.ts` | Tested deterministic ecology/economy projections; durable player-action and SQLite world-event write-through remains incomplete. | Issue #114 |
| `world-simulation.ts`, `world-state-repository.ts`, `world-state-cache.ts` | Event projection/rebuild foundations and repository tests exist; complete real-action write-through/acceptance remains open. | Roadmap P3 |
| `northern-marches-bundle.ts` | Authored content bundle is test-covered but not exposed in current Region 1 gameplay. | Issue #114 / future regional content |

Other inspected modules have active import paths through the app, API routes, campaign engine, database repository or local updater. In particular, NPC dialogue guard, campaign encounters, AI provider URL, updater stash, world tick, pixel asset painters and the current landscape/map renderers remain referenced.

## Repository-level findings

- The current tree contains 189 TypeScript/TSX files, including 111 production modules under `src/` and 44 test modules.
- `pnpm-lock.yaml` is present; the package manager is pinned to pnpm 10.0.0; CI uses frozen lockfile installs.
- `docs/FOUNDATION_ROADMAP.md` is the canonical roadmap. The root `ROADMAP.md` now points to it.
- The three removals above are limited to confirmed unreachable UI/wrapper code. Domain foundations with an approved roadmap destination were not deleted just because they are not yet wired to the player journey.
