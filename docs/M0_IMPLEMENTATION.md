# M0 — Foundation Implementation

**Status:** Complete — CI and user local Windows acceptance confirmed  
**Branch:** chore/m0-foundation  
**Base:** docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266  
**Goal:** An installable local browser application whose server, database, update notification, and CI can be tested before game-content development.

## Deliverables

1. Next.js App Router, React, TypeScript, and MUI v9.
2. MUI App Router cache integration for server-rendered styles.
3. Vanilla MUI components by default; minimal custom CSS.
4. Node.js local server bound to 127.0.0.1.
5. SQLite persistence via better-sqlite3 and Drizzle.
6. Versioned SQLite migrations and isolated test databases.
7. GitHub main-branch update notification only; no automatic download, install, replacement, Git pull, or restart.
8. Windows NSIS installer with bundled, SHA-256-verified Node.js LTS runtime.
9. Local launcher, health endpoint, stop/restart, and save-data separation.
10. Comprehensive GitHub Actions CI for quality, security, unit/integration, browser E2E, Windows packaging, and installed-app smoke tests.

## Local development

Use the pinned Node.js version in `.nvmrc`.

- `npm install` on the first checkout when no lockfile is present; `npm ci` for subsequent clean installs when package-lock.json is available. CI generates and shares a resolved lockfile artifact for all jobs.
- `npm run db:migrate`
- `npm run dev`
- Open `http://127.0.0.1:3000`

Checks:

- `npm run lint`
- `npm run typecheck`
- `npm run test:unit`
- `npm run test:integration`
- `npm run build`
- `npm run test:e2e` after a production build
- `npm run db:check`

NPM install scripts are explicitly approved only for the pinned better-sqlite3 and esbuild versions required for native SQLite and bundling. A scoped override keeps the deprecated Drizzle Kit transitive esbuild dependency on patched 0.25.12. Use `ATOM_DATA_DIR` to point tests at a temporary database directory. Real player data must never be placed in the Git working tree.

## Windows installer

The Windows package uses NSIS and includes the official Node.js LTS Windows x64 distribution after SHA-256 verification. It stages the Next.js standalone server, static assets, migration files, build metadata, and local launcher.

Installation target: `%LOCALAPPDATA%\Programs\Atom`.

Persistent player data: `%LOCALAPPDATA%\Atom\data`, with separate backup, config, logs, and process-control directories.

The installer acceptance script performs silent install, launches the local server, verifies the health endpoint and SQLite file, stops and restarts Atom, uninstalls the application, and confirms that player data remains.

## Update notification contract

Production builds from main compare their embedded source commit against the public GitHub main commit. Development/feature branches report that the check is not applicable. Network errors and GitHub rate limits are non-fatal. A newer commit produces a GitHub comparison link.

Atom never performs automatic Git pulls, downloads, installations, file replacements, migrations, restarts, or rollbacks.

## Required CI coverage

See `.github/workflows/ci.yml`.

- Dependency resolution and package-lock artifact.
- npm audit at high severity and dependency tree verification.
- ESLint and strict TypeScript.
- Unit tests and SQLite migration/integration tests.
- Next.js standalone production build.
- Chromium Playwright E2E and failure diagnostics.
- Windows native SQLite loading.
- NSIS installer build.
- Clean install, localhost launch, SQLite health, restart, uninstall and save preservation.
- A final required CI gate that fails if any required job fails or is skipped.

## M0 completion criteria

M0 is **not complete** until all of the following are true:

1. GitHub Actions passes on the final M0 branch head.
2. The Windows installer artifact is generated and passes the Windows clean-install smoke test.
3. The installer is downloaded and installed on the user's local Windows machine.
4. Atom opens in the user's regular browser and binds to loopback only.
5. Local SQLite is created and verified.
6. Stop/restart preserves database data.
7. Uninstall preserves player data.
8. Update check is notification-only and gameplay works with GitHub unavailable.
9. The user confirms local installation and playtest.

CI evidence is necessary but does not replace the user's local installation test.

## Explicitly deferred

- Character illustrations, backgrounds, animations, and art pipeline.
- Advanced visual redesign.
- Character creation and actual gameplay systems (M1–M3).
- Custom machine learning experiments (M4).
- Multiplayer server implementation.


## Additional approved UI direction

- Use vanilla MUI v9 components by default.
- Keep custom CSS to an absolute minimum; use MUI props, slots, theme and sx API.
- Do not introduce Tailwind or a competing component framework.
- Do not prioritize artwork, illustrations, decorative backgrounds or visual polish in M0.
- Prioritize story, progression, usability, functionality, stability and playability.

## Local acceptance

See docs/M0_LOCAL_TEST_GUIDE.md and scripts/Test-Installed-Atom.ps1. M0 local acceptance was confirmed by the user on 2026-12-27: the Windows installer works on their machine. Combined with the successful final CI gate, M0 acceptance is complete.
