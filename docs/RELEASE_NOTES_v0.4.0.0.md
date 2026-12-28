# Atom v0.4.0.0 — M3 First Playable

**Channel:** Development  
**Release type:** Milestone build; not a stable release  
**Milestone:** M3 — Gameplay / First Playable

## Player-facing additions

- Create or load a persistent character and enter the Central Plains at Kaifeng.
- Travel through connected locations while world time and autonomous NPC simulation advance.
- Interact with NPCs through authored, contextual dialogue choices.
- Accept quests with prerequisites and gather, defeat, and craft objectives.
- Track quest deadlines, completion, failure, and transactional one-time rewards.
- Enter persistent turn-based encounters with initiative, player/enemy turns, attacks, damage, conditions, defeat, victory, and encounter history.
- Buy and sell goods through persistent local markets with stock and supply/demand pricing.
- Equip purchased gear and craft versioned recipes, including Medicinal Salve and Iron Ingot.
- Resume player, quest, inventory, market, and active encounter state after browser reload, application restart, and installer upgrade.

## Reliability and compatibility

- M3 database changes use additive Drizzle migrations.
- Player saves remain outside application files and are preserved by installer upgrade and uninstall.
- The server remains authoritative for rules, combat, quest progression, inventory, and economy transactions.
- Gameplay remains local-first and does not require an AI model or external service.
- The UI continues to use React, Next.js App Router, and MUI v9.

## Verification

- M3.5 PR #19: [CI run 52284588714](https://github.com/snowep/Atom/actions/runs/52284588714) passed the complete browser and Windows installer acceptance gates.
- Post-merge main CI: [run 52290613415](https://github.com/snowep/Atom/actions/runs/52290613415) passed quality/dependency/database checks, Chromium E2E, standalone production build, Windows install/upgrade/persistence/uninstall, installer publication, and the required M0 gate.
- Documentation reconciliation PR #20: [CI run 52291408598](https://github.com/snowep/Atom/actions/runs/52291408598) passed all required gates.

## Installation

Use the CI-published Windows installer for v0.4.0.0 after the release-preparation PR is merged and the public manifest is verified. Existing Atom installations should be upgraded by running the installer manually. The installer must preserve the existing player-data directory.

No stable release tag is created for this development build.
