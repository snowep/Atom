# M3 — First Playable Acceptance Record

**Target build:** v0.4.0.0 (development)  
**Scope:** M3.1–M3.5 gameplay vertical slice  
**Canonical implementation record:** [M3_IMPLEMENTATION.md](./M3_IMPLEMENTATION.md)

## Acceptance criteria

### M3.1 — Player agency and exploration

- [x] Character presence is persisted in the world.
- [x] Travel is restricted to explicit location connections and advances world time.
- [x] NPC interaction uses authored, state-aware dialogue choices.
- [x] Gathering checks node stock and inventory limits, then persists inventory and world events.
- [x] Player actions advance the deterministic world simulation.

### M3.2 — Quest lifecycle

- [x] Quest definitions are versioned and validated.
- [x] Quest state persists per character across restart.
- [x] Gather, defeat, and craft objectives advance from authoritative game events.
- [x] Prerequisites and deadlines are enforced.
- [x] Rewards are granted transactionally and idempotently.

### M3.3 — Encounters and combat

- [x] Encounter state and turn order persist.
- [x] Player/enemy turns and action validation are server-authoritative.
- [x] Weapon attacks, damage, conditions, and defeat use the rules engine.
- [x] Encounter events and dice rolls are persisted.
- [x] Encounter progress survives browser reload and application restart.

### M3.4 — Economy and crafting

- [x] Market stock, supply, demand, prices, and player currency persist.
- [x] Buy and sell transactions are atomic and replay-safe.
- [x] Crafting recipes are versioned.
- [x] Crafting consumes ingredients and grants outputs atomically.
- [x] Equipment remains connected to character rules.

### M3.5 — First playable

- [x] MUI v9 gameplay workspace exposes the first playable systems.
- [x] Playwright covers the player vertical slice in Chromium, Firefox, and WebKit, with a separate local server and SQLite data directory per browser project.
- [x] Database integration tests cover persistence and transactions.
- [x] Windows installer tests cover install, launch, upgrade, persistence, and uninstall.
- [x] User data is preserved across in-place upgrades and uninstall.

## Post-M3 hardening follow-up

- [x] Character names are trimmed, NFC-normalized, length-bounded, and reject control characters.
- [x] Mutating gameplay API routes have a route-scoped request limiter.
- [x] The local world scheduler guards against overlapping ticks within one Node.js process.
- [x] Multi-process scheduler exclusion via an atomic SQLite lease stored in app metadata; expired leases permit crash recovery.
- [x] Expanded authored quest and crafting catalog with a prerequisite-gated spirit bamboo gathering and training staff crafting chain.
- [x] Direct NPC simulation coverage for training, travel, rest, work, gathering, and social relationships.
- [x] Scheduler lease coverage for contention, release, stale-owner takeover, and invalid lease inputs.
- [x] Direct scheduler integration coverage for startup initialization, active-lease skipping, and release after a scheduled tick.
- [x] World, play, and character routes provide MUI loading skeletons and retryable error boundaries.
- [x] World and character play views receive changed server snapshots over SSE, with reconnect-aware status.
- [x] SSE transport tests cover initial delivery, unchanged snapshots, temporary failures, and recovery.
- [x] Playwright verifies world snapshot changes reach an open dashboard and the last snapshot remains visible when the event stream disconnects.

### Additional hardening delivered in the current improvement pass

- [x] Dice expressions use an explicit lexer and grammar parser; malformed token boundaries, keep modifiers, and whitespace cases have unit coverage.
- [x] A dedicated SQLite worker thread performs integrity checks, verified VACUUM snapshots, and retention-based world-event archival.
- [x] World-event archival retains events referenced by NPC memories and records archived rows separately.
- [x] Inventory items expose rarity, weight, and coin value; character inventory responses include aggregate carried weight and value.
- [x] English and Simplified Chinese locale switching is persisted locally and covers the home screen, world dashboard, player-world actions, equipment/inventory labels, and save-management interface. The detailed character creation, combat, and rules panels still contain untranslated copy.
- [x] Save export produces a verified SQLite snapshot; import validates uploads and creates a rollback backup before replacing the active database.
- [x] E2E coverage checks valid SQLite export and rejection of corrupt imports without modifying the active save.
- [x] Playwright defines isolated Chromium, Firefox, and WebKit projects with separate ports and SQLite directories; the full E2E suite is run in each project.
- [x] ESLint enables TypeScript-aware unused-variable errors and import declaration sorting (warning severity during the initial cleanup pass).

**Scope note:** the worker isolates database maintenance, backup, validation, and archive operations. The existing synchronous Drizzle gameplay query API has not yet been converted to asynchronous worker RPC. Chinese translations currently cover the main entry points and world dashboard; some detailed character/game panels remain English.

## Verification policy

The checkboxes above describe implementation coverage, not a claim that the current pull request passed CI. Current branch verification must be read from the pull request's checks. Do not merge until all required checks pass on the latest head commit.
