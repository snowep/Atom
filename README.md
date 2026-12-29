# Atom

Atom is a local-first, browser-based Wuxia/Murim role-playing game built around a persistent simulated world.

## Current milestone

**M3 — Gameplay / First Playable (complete); the v0.5.0.0 major hardening increment adds the 18-item improvement pass.** M3.1–M3.5 are merged into main through PRs #13, #14, #16, #18, and #19. The complete vertical slice covers character creation, exploration, NPC dialogue, quests, gathering, persistent combat, market trading, equipment, crafting, and browser/installer save continuity. PR #19 CI run `52284588714` passed all required feature gates. Post-merge main CI run `52290613415` passed all required gates. The proposed application version is v0.5.0.0 (development release candidate; PR #25 validation pending). The M3 acceptance and main CI run `52290613415` passed. No stable release tag exists.

## Fixed constraints

- React, Next.js App Router, TypeScript, and MUI v9.
- Use vanilla MUI components by default. Keep custom CSS to a minimum.
- Local Node.js application server and SQLite database through Drizzle ORM.
- Windows installer from M0; the game runs in the player's normal browser.
- No Electron, Tauri, embedded browser, cloud gameplay dependency, external AI model, hosted inference, or llama.cpp.
- World simulation is deterministic and local. NPCs do not require AI models or internet access.
- Save data is separate from application files.
- Use all D&D SRD polyhedral dice: d4, d6, d8, d10, d12, d20 and percentile d100. Do not force every mechanic to d20.

## Local development

Requires the pinned Node.js runtime listed in .nvmrc and pnpm 12.31.0 (pinned in package.json).

1. pnpm install --frozen-lockfile
2. pnpm run db:migrate
3. pnpm dev
4. Open http://127.0.0.1:3000.

Checks: pnpm run lint, pnpm run typecheck, pnpm run test:unit, pnpm run test:integration, pnpm run build, and pnpm run test:e2e.

The Windows installer is built and smoke-tested by CI. Player data is stored separately from application files and is preserved by the uninstaller.

## Project documents

- docs/MASTER_PLAN.md — approved M0–M6 roadmap.
- docs/M0_IMPLEMENTATION.md — M0 scope and acceptance criteria.
- docs/M1_IMPLEMENTATION.md — M1 scope and acceptance criteria.
- docs/M2_IMPLEMENTATION.md — M2 implementation and acceptance mapping.
- docs/M3_IMPLEMENTATION.md — M3 first-playable vertical slice and acceptance mapping.
- docs/DECISIONS.md — approved technical/game decisions.
- docs/BRANCH_AND_VERSION_POLICY.md — branch and version governance.
- docs/BRANCH_REGISTER.md — maintained branch ledger.
- .env.example — supported local environment configuration.
- LICENSE — repository rights and third-party license boundary notice.
- CHANGELOG.md — application changes.

## Versioning

Atom uses vW.X.Y.Z. M0 was v0.1.0.0, M1 was v0.2.0.0, the updater improvement was v0.2.1.0, and M2 baseline was v0.3.0.0. The proposed release build is v0.5.0.0 (major hardening development release; PR #25 validation pending). The updater validates the latest successful main build and public manifest, verifies installer size, executable header and SHA-256, replaces the saved installer in a single rename operation in `Downloads/Atom`, and launches the verified executable. A failed replacement preserves the previous installer. No stable release tag exists; the first stable release target remains v1.0.0.0 after M6 acceptance.
