# Atom

Atom is a local-first, browser-based Wuxia/Murim role-playing game built around a persistent simulated world.

## Current status

**M3 — Gameplay / First Playable is complete.** The main branch includes character creation, exploration, NPC interaction, quests, gathering, persistent turn-based combat, markets, equipment, crafting, save continuity, and cross-browser/Windows-installer acceptance.

**RIME free-text NPC dialogue is integrated.** NPC conversation uses deterministic intent matching, contextual quest resolution, authored dialogue graphs, and persisted conversation history. It does not use an external LLM, pretrained model, hosted inference, or runtime network dependency.

The current main-branch application version is **v0.5.3.1** (development channel; its public unsigned-capable installer is published). **M4 — Custom Intelligence is in progress.** M4.1–M4.5 add deterministic NPC planning, NPC-scoped memories, bounded multi-step goal travel, held-out planner evaluation and more consequential NPC needs/market/world signals. M4 remains open for its final baseline/quality acceptance review. After M4 is accepted, the approved **Depth of Play** milestone comes before M5; it builds item instances, use-based mastery, production quality, techniques/Qi, loot/enemies, event log/titles and hidden unlocks before content expansion. See `docs/M4_IMPLEMENTATION.md` and `docs/DEPTH_OF_PLAY.md`.

No stable release tag exists. The first stable release remains v1.0.0.0 after M6 acceptance.

## Fixed constraints

- React, Next.js App Router, TypeScript, and MUI v9. Do not downgrade MUI.
- Local Node.js application server and SQLite database through Drizzle ORM.
- The game runs in the player's normal browser; no Electron, Tauri, or embedded browser.
- No mandatory cloud gameplay service or external AI inference.
- Game outcomes are authoritative in the local game engine, never generated narrative.
- Saves are stored separately from application files and preserved by uninstall.
- Gameplay and world simulation continue when GitHub is unreachable.
- Updates are user-initiated. Atom may check GitHub and offer **Download & Update**; it does not silently pull, download, install, replace files, migrate saves, or restart.

## Local development

Requires the pinned Node.js runtime listed in `.nvmrc` and pnpm 12.31.0 (pinned in `package.json`).

1. `pnpm install --frozen-lockfile`
2. `pnpm run db:migrate`
3. `pnpm dev`
4. Open http://127.0.0.1:3000.

Developer-only dice, manual condition, manual attack, direct inventory-grant, and health-override tools are disabled by default. To enable the sandbox for local development, set `ATOM_ENABLE_DEVELOPER_TOOLS=1` in the server environment before starting Atom. Do not enable this flag in a player-facing installation.

Checks: `pnpm run lint`, `pnpm run typecheck`, `pnpm run test:unit`, `pnpm run test:integration`, `pnpm run build`, and `pnpm run test:e2e`.

The Windows installer is built and smoke-tested by CI. Player data is stored separately from application files and is preserved by the uninstaller.

## Project documents

- `docs/MASTER_PLAN.md` — approved M0–M6 roadmap and product constraints.
- `docs/M0_IMPLEMENTATION.md` — local foundation, installer, and CI.
- `docs/M1_IMPLEMENTATION.md` — character and rules engine.
- `docs/M2_IMPLEMENTATION.md` — persistent world simulation.
- `docs/M3_IMPLEMENTATION.md` — first-playable gameplay and acceptance mapping.
- `docs/DEPTH_OF_PLAY.md` — corrected code-reading audit, score snapshot and approved Depth of Play milestone.
- `docs/RIME_DIALOGUE_ENGINE.md` — deterministic NPC free-text dialogue.
- `docs/RULES_TRACEABILITY.md` — rules-to-code traceability.
- `docs/DECISIONS.md` — approved technical and game decisions.
- `docs/BRANCH_AND_VERSION_POLICY.md` — branch and version governance.
- `docs/BRANCH_REGISTER.md` — maintained branch ledger.
- `docs/CLIENT_UPDATER.md` — verified, user-initiated installer update flow.
- `docs/AUDIT_FOLLOWUPS.md` — status of the historical 20-item code audit.
- `CONTRIBUTING.md` — setup, checks, and pull-request requirements.
- `CHANGELOG.md` — application changes by version.
