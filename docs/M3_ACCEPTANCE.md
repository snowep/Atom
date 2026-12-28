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

## Verification policy

The checkboxes above describe implementation coverage, not a claim that the current pull request passed CI. Current branch verification must be read from the pull request's checks. Do not merge until all required checks pass on the latest head commit.
