# Changelog

## v0.5.3.1 — NPC and living-world patch (development build)

### Updater
- Made code signing optional for installer distribution. The updater accepts genuinely unsigned installers after exact SHA-256/size/file-header checks and still rejects invalid signatures or a mismatched pinned publisher.
- Updated CI to publish the tested unsigned Windows installer when no signing certificate is configured, then download and verify the public installer manifest and executable.

### Added
- Added deterministic utility-based choices for NPCs when their scheduled work is finished, using needs, personality, skills, long-term goals, and nearby opportunities while preserving authored schedules.
- Added NPC-specific memory retrieval for dialogue, ranking relevant memories by topic and recency and distinguishing direct observations from rumors; NPCs cannot automatically access another NPC's private memories.
- Added bounded NPC goal journeys of up to four travel steps, followed by the goal action at the destination, with hourly route replanning and schedule or severe-need interruptions.
- Added a held-out NPC planner evaluation using eight additional behavior profiles and sixteen deterministic seeds per profile (128 decisions), checking repeatability, action feasibility, behavior diversity, and four-hop route reachability against the earlier adjacent-destination planner.
- Added hunger-aware NPC meal decisions: NPCs eat carried food first or purchase food from a local market when they can afford it.
- Added profession-specific local production for herbalists, innkeepers, blacksmiths, fishers, and farmers.
- Added persistent location events for weather, resource, food, and market changes, including quiet-period suppression to avoid repetitive event spam.
- Added limited local rumor spread, with each receiving NPC retaining its own rumor memory.
- Connected faction treasury and influence changes to member work and training activity.

### Changed
- Made local market stock and prices respond to actual production and purchases instead of creating inventory simply because time passed.
- Added food stock to all current locations and an idempotent backfill for existing local worlds.

### Fixed
- Made NPC food-availability planning check both market stock and the NPC's available wealth, preventing repeated meal attempts at food the NPC cannot afford.
- Added regression coverage for stocked-but-unaffordable markets so NPCs can continue suitable work instead of getting stuck trying to buy food.

### Verification
- PR #38 full CI run #52882578821 passed, including the Required M0 gate, quality/security/database checks, production build, Chromium/Firefox/WebKit E2E, and Windows installer lifecycle tests.
- PR #39 full CI run #52883421523 passed the same required checks.
- Merged main commit `4187c5d198885a7bcd46af6a8fe2887f746c16b5` passed post-merge main CI run #52884034187.
- Development channel only. This patch does not complete M4 or declare a stable release; v1.0.0.0 remains gated on M6 acceptance.

## v0.5.3.0 — Audit follow-ups and rules/API usability (development build)

### Added
- Added a server-authoritative derived-character-statistics endpoint so clients can request one consistent calculation.
- Added a bounded recent-dice-roll history endpoint and a MUI history panel with an animated result reveal.
- Added contested ability-check resolution, including advantage/disadvantage support and explicit tie handling.
- Added generated parser round-trip coverage, database history coverage, and browser acceptance checks for derived stats and dice history.
- Added GitHub bug-report and feature-request issue templates.

### Fixed
- Made inventory unequip mutations transactional, matching equip/add/remove transaction boundaries.
- Reconciled README milestone, current version, RIME, and manual installer update descriptions.

### Verification
- Development channel only. Main-branch publication remains gated on merge and successful full CI, including browser and Windows installer acceptance.
- No external AI dependency or new runtime package is introduced.
- No stable release tag is created; v1.0.0.0 remains gated on M6 acceptance.

All notable player-facing application changes will be recorded here.

## v0.5.1.0 — M3 content depth and item economy (development build)

### Added
- Expanded crafting from 4 to 12 versioned recipes, covering food preparation, herbal processing, weapons, shields and armor.
- Expanded the quest catalog from 5 to 15 versioned quests, adding gather-to-craft chains across the Central Plains, river crossing, bamboo grove and Azure Peak.
- Added validated rarity, weight in kilograms and base coin value directly to all 20 equipment catalog definitions. The existing `ITEM_ECONOMICS` export remains as a derived compatibility map.
- Added integration coverage for the iron-sand gathering and patrol-spear crafting quest chain.
- Added a browser-matrix smoke test that runs under the configured Chromium, Firefox and WebKit Playwright projects.

### Changed
- Bumped the development application version to v0.5.1.0 (package version 0.5.1).
- Confirmed the existing Playwright configuration and CI already install and run the complete E2E suite under Chromium, Firefox and WebKit; this change adds explicit matrix smoke coverage rather than duplicating existing browser configuration.

### Verification
- Full unit, integration, lint, strict TypeScript, production build, three-engine E2E and Windows installer CI are required for this development build.
- The release remains on the development channel. No stable release tag; v1.0.0.0 remains gated on M6 acceptance.

## v0.5.2.0 — RIME free-text NPC dialogue (development build)

### Added
- Added deterministic RIME NPC dialogue with Unicode-aware normalization, data-driven Zod-validated intent patterns, contextual quest/topic resolution, and seeded authored dialogue graphs.
- Persisted character/NPC conversation turns through additive SQLite migration 0015 and added a rate-limited API plus MUI v9 text-entry, history, and suggested-reply UI.
- Added unit, integration, and browser acceptance tests for the Li Xue road-bandit interaction, negation, pinyin/Simplified Chinese phrases, contextual follow-ups, and conversation persistence.

### Changed
- Bumped the development application version to v0.5.2.0 (package version 0.5.2).
- Preserved the existing choice-based NPC interaction endpoint and controls.

### Verification
- Requires lint, strict TypeScript, unit/integration/migration tests, production build, Chromium/Firefox/WebKit E2E, Windows installer tests, and the required M0 CI gate.
- No external LLM, pretrained model, hosted inference, or runtime network dependency is introduced.
- Development channel only; no stable tag. v1.0.0.0 remains gated on M6 acceptance.

## v0.5.0.0 — Major hardening and updater reliability (development build)

### Added
- Persistent cross-process scheduler leases with expiry, renewal, stale-owner takeover, and regression coverage.
- Expanded quest and crafting progression, inventory item rarity/weight/value, and world-event archival that preserves events referenced by NPC memories.
- Explicit dice-expression lexer and grammar parser with malformed-input and keep-modifier coverage.
- SQLite worker-thread operations for integrity checks, verified backups, archival, and compaction.
- Save export/import with validation, pre-import backup, and rollback protection.
- Live world/player updates over SSE with reconnect handling, bounded stream concurrency, and loading/error states.
- English and Simplified Chinese locale preference persistence, plus Chromium, Firefox, and WebKit acceptance coverage.

### Changed
- Hardened the client updater's installer replacement: a new verified installer is written to a unique temporary file and replaced in a single rename operation without first deleting the previous installer. If replacement fails, the previous installer remains in place.
- Retained manifest-to-main-commit matching, successful-main-CI gating, executable-header validation, bounded download streaming, and SHA-256 verification before launch.
- Standardized this major feature increment as v0.5.0.0.

### Verification
- The updater replacement path has a regression test for replacing an existing installer and confirming that no temporary partial file remains.
- PR and post-merge CI run #649 passed all required quality, build, cross-browser, Windows installer and public installer publishing gates. The public v0.5.0.0 installer manifest and binary were downloaded anonymously and verified against the release source commit, SHA-256 and size.
- Development build only; no stable release tag. The first stable release remains v1.0.0.0 after M6 acceptance.


## v0.4.0.0 — M3 First Playable (development build)

### Added
- Player world presence, connected-location travel, contextual NPC dialogue, resource gathering, and the first versioned gathering quest with a one-time transactional reward.
- Persistent turn-based encounters with initiative, player weapon attacks, enemy turns, critical damage, health/condition synchronization, encounter history, and victory rewards.
- MUI v9 encounter panel integrated into the first-playable gameplay workspace.
- Integration and Playwright coverage for exploration, quest completion, combat resolution, defeat, reward idempotency, and save/reload continuity.

### Notes
- M3.1 exploration and quest vertical slice merged through PR #13 as `d7de4b3b23ed5468b4aeec21c853eb715e27d43a`.
- M3.3 combat foundation merged through PR #14 as `b44b7cad67ea0ef66d18faea68a396f1a6c792a8`.
- M3.2 quest lifecycle and M3.3 quest/combat integration merged through PR #18 as `0395c7d4ea6d76de0f23f2fb1c39d0d03561d359`: versioned gather/defeat/craft objectives, prerequisites, NPC offers, deadlines, transactional idempotent rewards, encounter victory progress, and timed condition expiry.
- M3.4 economy/crafting core merged through PR #16 as `3f3a15c352cfcec79f9f882e7492a60f66c0e7bf`: persistent buy/sell transactions, dynamic market stock/prices, starter equipment, versioned recipes, and the MUI market/crafting panel.
- M3.5 complete Playwright and Windows installer acceptance merged through PR #19 as `0ccd758433f3a4591d42f8d982decb1a4c8a9117`. PR CI run `52284588714` passed all required feature gates, including the full browser loop and installer upgrade/save-preservation test.
- Post-merge main CI run `52290613415` passed all required gates, including public installer publication. This version is the first M3 development build. It is not a stable release; no Git tag is created.

## v0.3.0.1 — Updater reliability fix (development build)

### Fixed
- Save the SHA-256 verified installer into the user's persistent `Downloads/Atom` folder instead of an opaque temporary directory.
- Launch the verified NSIS executable directly and return success only after Windows reports that the installer process has spawned.
- Expose the exact saved installer path in the client after download.
- Increase GitHub update metadata timeouts and report HTTP failures, unauthenticated API rate limits, timeouts, CI status, and manifest mismatch reasons.
- Display installed version/commit and latest main commit in the update panel.
- Normalize bracketed IPv6 loopback hostnames in same-origin updater request validation.

### Verification
- Added tests for persistent Downloads-folder writes, invalid local filenames, update diagnostics, rate-limit handling, and loopback origin validation.
- PR #11 merged into main as `d8d5913bd594830222b0977d570b9efa252257de`; main CI run `52259604089` passed, including public installer publication and anonymous integrity verification.
- v0.2.1.0 must be manually upgraded to v0.3.0.1 once; subsequent Download & Update operations use the corrected flow.

## v0.3.0.0 — M2 Living World (merged development build)

### Added
- Persistent Central Plains world with Kaifeng, Whispering Bamboo Grove, Jade River Crossing and Azure Peak.
- Autonomous NPC schedules, needs, goals, profession and martial progression, travel, gathering, work, training and rest.
- Deterministic seeded world simulation with a local Node.js background scheduler.
- NPC relationships, witnessed memories, limited local rumor propagation and explicit knowledge boundaries.
- Persistent factions, resource regeneration, local market supply/demand and world events.
- Bounded offline progression: up to 72 simulated hours on return, with excess elapsed time skipped.
- World dashboard and a controlled six-hour simulation action for local inspection.

### Notes
- M2 merged into main through PR #9 as `462823ba622b632ebac0064a04705c5ac66021b2` on 2026-12-28.
- Main CI run `52253093171` passed the quality/database, standalone build, Chromium, Windows installer smoke-test and public installer publication jobs.
- Published Windows installer: [Atom-Setup-v0.3.0.0.exe](https://raw.githubusercontent.com/snowep/Atom/installer-downloads/Atom-Setup-v0.3.0.0.exe), 51,739,532 bytes, SHA-256 `b3c427414eaf711b0f217de31e378aa693fd82741cde200fc10f1001891ca91c`.
- This is a development build, not a stable release; no stable release tag is created.
- No external AI model, network service or online dependency is used for world simulation.

## v0.2.1.0 — Direct client updater (development build)

> Superseded by v0.3.0.1 after the updater reliability fix.

### Added
- Download & Update action in the Atom client for the latest successful main-branch Windows build.
- Server-side installer discovery tied to the exact main commit and successful CI run.
- Public installer manifest containing source commit, version, filename, byte size, and SHA-256 digest.
- Direct public EXE download, bounded streaming, executable-header validation, SHA-256 verification, and interactive installer launch.
- CI publication of the installer and manifest after all required main-branch checks pass, followed by anonymous download and integrity verification.

### Changed
- Update notifications offer a direct client download only when the successful main build and public installer manifest match exactly.
- The updater keeps the normal interactive Windows installer wizard; the user confirms installation before the app is replaced.

### Notes
- Development build v0.2.1.0; no stable release tag is created.
- Existing v0.2.0.0 installations need one manual bootstrap installer run because that version does not contain the Download & Update client code. Subsequent updates can be started directly inside Atom.

## v0.2.0.0 — M1 Character and Rules Engine (development build)

### Added
- Persistent character creation and save/load with six adapted attributes and four Atom-original martial paths.
- DiceEngine with standard polyhedral dice, percentile d100, d3 conversion, safe expressions and auditable roll records.
- Ability checks, saving throws, attack rolls, damage and critical-hit resolution.
- XP progression, level-up health and Hit-Dice changes, and idempotent reward events.
- Health, healing, Short/Long Rest recovery, persistent conditions and rule/combat histories.
- Inventory and equipment persistence, Armor Class recalculation, weapon properties, grip, versatile damage, thrown/ranged distance and range penalties.
- SRD 5.2.1 rule traceability with case-level test references.
- Validated-main-build update notification that links to the CI-published installer only after all required jobs pass.

### Changed
- Character workspace exposes training, equipment, recovery, combat, and persisted rules/combat history through MUI v9.
- Update checks distinguish a newer source commit from a validated installer build. Downloads and installation remain manual.

### Notes
- This is a development build, not a stable release.
- The app version is v0.2.0.0; no release tag is created by this change.
- M1 requires local Windows installation and user acceptance after the final main-branch build is available.

## v0.1.0.0 — M0 Foundation

### Added
- Next.js, React, and MUI v9 application foundation.
- Local SQLite/Drizzle persistence and health endpoint.
- Read-only GitHub main update notifications.
- Windows installer and bundled local Node.js launcher.
- CI coverage for quality checks, tests, E2E, Windows packaging, and installer smoke testing.

### Notes
- This was the initial development baseline; it was not a stable release.
