# Atom

Atom is a local-first, browser-based Wuxia/Murim role-playing game built around a persistent simulated world.

## Current milestone

**M0 — Foundation.** Establish the Next.js application, MUI v9 interface, local SQLite persistence, Windows installer/launcher, update notifications, and comprehensive automated CI. The first playable game is targeted for the end of M3.

## Fixed constraints

- React, Next.js App Router, TypeScript, and MUI v9.
- Use vanilla MUI components by default. Keep custom CSS to a minimum.
- Local Node.js application server and SQLite database through Drizzle ORM.
- Windows installer from M0; the game runs in the player's normal browser.
- No Electron, Tauri, embedded browser, cloud gameplay dependency, external AI model, hosted inference, or llama.cpp.
- GitHub main-branch update notification only. No automatic download, install, file replacement, Git pull, database update, or restart.
- Use all D&D SRD polyhedral dice: d4, d6, d8, d10, d12, d20 and percentile d100. Do not force every mechanic to d20.
- Prioritize story, progression, functionality, stability, and playability. Artwork is not an M0 priority.

## Local development

Requires the pinned Node.js LTS runtime listed in `.nvmrc`.

1. `npm install` (generates the first local lockfile; subsequent clean installs can use `npm ci` once that lockfile is committed)
2. `npm run db:migrate`
3. `npm run dev`
4. Open http://127.0.0.1:3000.

Checks: `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:integration`, `npm run build`, and `npm run test:e2e`.

The Windows installer is built and smoke-tested by CI. M0 is not complete until the installer is also installed and tested locally on Windows.

## Project documents

- `docs/MASTER_PLAN.md` — approved M0–M6 roadmap.
- `docs/M0_IMPLEMENTATION.md` — M0 scope and acceptance criteria.
- `docs/DECISIONS.md` — approved technical/game decisions.
- `docs/BRANCH_AND_VERSION_POLICY.md` — branch and version governance.
- `docs/BRANCH_REGISTER.md` — maintained branch ledger.
- `CHANGELOG.md` — application changes.

## Versioning

Atom uses `vW.X.Y.Z`. `0.1.0.0` is the initial development baseline, not a released version until a validated installer has been produced and the release process completed.


## UI and gameplay priorities

Use vanilla MUI v9 components by default. Keep custom CSS minimal; configure components through supported props, slots, theme and sx API. Do not add Tailwind or another component framework. Prioritize story, progression, functionality, stability and playability over artwork or decorative visual polish.

## Local Windows acceptance

See docs/M0_LOCAL_TEST_GUIDE.md. M0 is not complete until the Windows installer is installed and tested locally by the user.
