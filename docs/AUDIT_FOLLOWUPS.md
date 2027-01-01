# Atom — Historical Audit Follow-ups

**Source audit:** user-provided review of commit `ac3ce3f`, application v0.2.1  
**Historical comparison baseline:** `main` at `c9c537a2e161ed67d59b2219228700ae9b2bdc81`, application v0.5.2.0  
**Historical baseline CI:** run `52561725713` (run 691), passed  
**Historical follow-up branch:** `chore/audit-followups-v0.5.2`, which prepared v0.5.3.0

> **Historical record:** This file documents the earlier 20-item audit only. It is not the current code audit or current backlog. The current code-reading baseline is main `61f04841cf32fa1786667cde4b677c54fed7e7fc`, application v0.5.3.1. See [DEPTH_OF_PLAY.md](./DEPTH_OF_PLAY.md) for corrected findings, qualitative scores, immediate fixes and the approved post-M4 milestone.

The original review predates the completed M2/M3 work and later v0.5.x improvements. Keep its implementation history for traceability, but use the Depth of Play assessment for current planning.

| # | Historical suggestion | Current status | Evidence / disposition |
|---:|---|---|---|
| 1 | Reconcile README and updater behavior | **Updated in this branch** | README now describes the current M3/RIME state, v0.5.2.0 on main, and the user-initiated Download & Update flow. The detailed security flow remains in `docs/CLIENT_UPDATER.md`. |
| 2 | Sanitize names and martial paths | **Implemented** | Character names are NFC-normalized and reject C0/C1 controls. Martial paths are checked against the finite martial-path catalogue; arbitrary user-supplied path strings are not persisted. Unicode names remain supported. |
| 3 | Transaction-wrap inventory/equipment mutations | **Implemented** | Add, equip, and remove already use SQLite transactions. Unequip now uses a transaction as well. Existing inventory integration tests cover slot replacement and unequip. |
| 4 | Add derived-stat API | **Implemented in this branch** | Added `GET /api/characters/[id]/derived`, using the server-side `deriveCharacterStats` implementation, plus Playwright coverage. |
| 5 | Unify service-layer database injection | **Mostly consistent; not fully standardized** | Core character, inventory, health, world, economy, quest, combat, and dialogue services accept a database handle for tests or use the shared local database. The world scheduler owns its lifecycle and is intentionally not converted as part of this focused follow-up. |
| 6 | Extract catalogs into JSON/YAML | **Deferred** | Item, weapon, quest, and recipe data are currently typed TypeScript catalog definitions; dialogue intent patterns already use JSON with validation. A full content-authoring format migration should be done with a content tooling requirement, not as a mechanical file conversion. |
| 7 | Apply all weapon-property effects | **Partially implemented** | Grip, versatile damage, thrown ranges, normal/long range and range disadvantage are executable. Finesse, heavy, light, loading, and reach need additional weapon/content and actor-size/action models before they can be resolved correctly. |
| 8 | Add opportunity-attack triggers | **Deferred** | The current encounter model does not model tactical actor positions and movement paths, so there is no authoritative movement trigger on which to resolve opportunity attacks. |
| 9 | Add contested d20 checks | **Implemented in this branch** | Added contested ability-check resolution, per-side modifiers, advantage/disadvantage, and explicit tie/no-winner behavior, with unit tests. |
| 10 | Add property-based dice parser tests | **Partially implemented** | Added a deterministic generated round-trip matrix across supported die sizes, counts, keep rules, and modifiers. The `fast-check` package was not added; the current tests have no additional runtime dependency. |
| 11 | Generate OpenAPI documentation | **Deferred** | The app currently exposes a local first-party API and has no external client SDK requirement. A complete spec should be generated from route schemas when a second client is planned, to avoid a drifting hand-maintained document. |
| 12 | Make health endpoint test database connectivity | **Already implemented** | `GET /api/health` runs `SELECT 1` through the SQLite connection and returns 503 when the query fails. |
| 13 | Add backup/restore UI | **Already implemented** | The home screen exposes save export/import. Import validates the SQLite save, creates a safety backup, and rolls back on failure. |
| 14 | Add optimistic UI updates | **Deferred** | Inventory changes currently wait for the authoritative server response. This avoids presenting speculative inventory totals or armor class as committed game state; a later UX pass can add optimistic presentation with rollback. |
| 15 | Add dice roll animation/history | **Implemented in this branch** | Added a short MUI result reveal and a persisted recent-roll panel backed by a bounded history endpoint, with integration and browser coverage. |
| 16 | Add keyboard shortcuts | **Partially covered by native behavior** | The dice form already submits with Enter through standard form behavior. Ctrl+S is not meaningful for character persistence because character changes are saved immediately; no separate manual-save action exists. |
| 17 | Add dark/light theme toggle | **Deferred** | The app currently uses a single MUI theme. Theme selection belongs in the planned global UI redesign so tokens, persistence, contrast, and all screens are handled consistently. |
| 18 | Add character-record schema migrations | **Deferred** | `CharacterRecord` currently has `schemaVersion: 1` and a strict validator, but no cross-version payload migration registry. No new record shape is required by this follow-up; add explicit migrations when a real v2 payload is introduced. |
| 19 | Rate-limit dice/API routes | **Already implemented** | Route-scoped sliding-window limits and tests cover player-changing POST routes, including dice rolls, character actions, combat, economy, and world actions. |
| 20 | Add CONTRIBUTING and issue templates | **Implemented** | `CONTRIBUTING.md` already documents setup and PR checks. Bug-report and feature-request templates are added in this branch. |

## Architectural suggestions from the source audit

- **Event history:** combat and character-health changes have append-only event records; conditions and some other state remain snapshot-oriented. Full event sourcing is not yet implemented.
- **Effect system:** condition effects remain explicit rule functions/sets rather than a general-purpose effect DSL. Keep rule behavior explicit until a measured content need justifies a DSL.
- **Localization:** English and Simplified Chinese preference and gameplay UI coverage are already implemented; several rule/character areas still have untranslated copy.

## Release and acceptance

This follow-up is prepared as development version **v0.5.3.0** (package version **0.5.3**). Do not treat it as released until the PR merges and main CI successfully builds, tests, publishes, and anonymously verifies the versioned Windows installer. The current project milestone remains M3 complete; M4 Custom Intelligence is the next planned milestone and is not marked complete by these audit fixes.
