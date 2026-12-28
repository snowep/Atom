# M0 — Foundation Implementation

**Status:** Complete — original M0 acceptance and M0 data-safety hardening passed CI  
**Hardening merge:** PR #2 squash-merged to main as 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 on 2026-12-28  
**Goal:** An installable local browser application whose server, database, update notification, and CI can be tested before game-content development.

## Deliverables

1. Next.js App Router, React, TypeScript, and MUI v9.
2. MUI App Router cache integration for server-rendered styles.
3. Vanilla MUI components by default; minimal custom CSS.
4. Node.js local server bound to 127.0.0.1.
5. SQLite persistence via better-sqlite3 and Drizzle.
6. Versioned SQLite migrations and isolated test databases.
7. GitHub main-branch update notifications plus a user-initiated Windows installer download flow with SHA-256 verification and interactive installer handoff. No automatic silent installation, Git pull, or in-place executable replacement.
8. Windows NSIS installer with bundled, SHA-256-verified Node.js LTS runtime.
9. Local launcher, health endpoint, stop/restart, and save-data separation.
10. Comprehensive GitHub Actions CI for quality, security, unit/integration, browser E2E, Windows packaging, and installed-app smoke tests.

## Local development

Use the pinned Node.js version in `.nvmrc`.

- `npm install` on the first checkout when no lockfile is present; `npm ci` for subsequent clean installs when `package-lock.json` is available. CI generates and shares a resolved lockfile artifact for all jobs.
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

Installation target: `%LOCALAPPDATA%\Programs\Atom` by default. The installer does not expose a folder-selection page.

Persistent player data: `%LOCALAPPDATA%\Atom\data`, with separate backup, config, logs, and process-control directories.

On upgrade, the installer stops the existing Atom server first, then replaces only the `app`, `runtime`, and `launcher` directories. It preserves the install root and every other file there, including any data that may be stored under a legacy/custom install location.

On uninstall, NSIS removes Start Menu/Desktop shortcuts, registry entries, `app`, `runtime`, `launcher`, and `Uninstall.exe`. It does not recursively remove the installation root. The root is removed only if it is empty. Player data, backups, configuration, and logs are preserved.

The Windows installer smoke test performs clean installation, starts the existing server, writes a unique marker into SQLite, performs an in-place upgrade, verifies stale app/runtime/launcher files were replaced, restarts Atom and checks that the marker survived, then uninstalls and verifies the database remains. The test refuses to delete an existing Atom installation before its clean-install test.

## Pre-migration backups

Before applying Drizzle migrations to an existing database, Atom compares the latest migration timestamp in `drizzle/meta/_journal.json` with the latest timestamp recorded in `__drizzle_migrations`.

If a migration is pending, Atom creates the configured backup directory and runs SQLite `VACUUM INTO` to produce a standalone, integrity-checked snapshot before Drizzle applies the migration. By default, backups are stored beside the data directory in `%LOCALAPPDATA%\Atom\backups`. `ATOM_BACKUP_DIR` can override the location for tests or managed installations. If the backup cannot be created or verified, application startup stops and the migration is not run.

## Update notification contract

Production builds from main compare their embedded source commit against the public GitHub main commit. If main has advanced, Atom also checks the exact commit’s main-branch CI run and reads the main version manifest. A build is offered as installable only after the required CI workflow has completed successfully; the notification links to that workflow run and its installer artifact. A newer source commit without a successful CI run is reported as source-ahead, not as an installable update. Unstamped development builds without a real source commit report that the check is not applicable. An installed build from a feature branch can still compare its recorded source commit against main. Network errors and GitHub rate limits are non-fatal.

Atom never performs automatic Git pulls, silent installations, in-place executable replacement, migrations, or rollbacks. The user may explicitly choose Download & Update; Atom fetches the published public installer, verifies its manifest size and SHA-256 digest, and launches the existing interactive NSIS installer. The installer stops the running app, replaces application-owned directories, preserves player data, and restarts Atom from its Finish page. The user may explicitly select Download & Update; Atom then downloads the installer, verifies the artifact's SHA-256 digest, safely extracts it, and launches the existing interactive NSIS installer. The installer stops the running server, replaces application-owned directories, and restarts Atom from its Finish page. Player data remains outside the replaced directories.

## Required CI coverage

See `.github/workflows/ci.yml`.

- Dependency resolution and package-lock artifact.
- npm audit at high severity and dependency tree verification.
- ESLint and strict TypeScript.
- Unit tests and SQLite migration/integration tests, including a pending migration backup test.
- Next.js standalone production build.
- Chromium Playwright E2E and failure diagnostics.
- Windows native SQLite loading.
- NSIS installer build.
- Clean install, localhost launch, SQLite health, in-place upgrade with save preservation, restart, uninstall and save preservation.
- A final required CI gate that fails if any required job fails or is skipped.

## M0 completion record

The original M0 implementation was merged through PR #1 and its installer was confirmed locally by the user.

The M0 data-safety hardening was merged through PR #2 as `01bcd66ece87026eafc6b0d8f63bf63da30d7a55` on 2026-12-28. The full push and pull-request workflows passed on final hardening head `28a7d40b908a027860ccdedf532526a526b3994e`, including:
- Dependency security, lint, strict TypeScript, unit and SQLite migration/integration tests.
- Standalone production build and Chromium production browser tests.
- Windows installer packaging and smoke acceptance for clean install, in-place upgrade, SQLite data surviving upgrade, uninstall preserving saves, and the legacy layout where the install root contains the data directory.
- Required M0 CI gate.

The same hardening commit was incorporated into `feat/m1-character-rules-engine` through a merge commit with `main` as its second parent.

## Explicitly deferred

- Stable-port behavior, Host/Origin validation, PID ownership verification, committed package-lock, update version semantics, log rotation, and visible startup-error handling.
- Character illustrations, backgrounds, animations, and art pipeline.
- Advanced visual redesign.
- Character creation and gameplay systems beyond the current M1 branch.
- Custom machine learning experiments (M4).
- Multiplayer server implementation.

## Additional approved UI direction

- Use vanilla MUI v9 components by default.
- Keep custom CSS to an absolute minimum; use MUI props, slots, theme and sx API.
- Do not introduce Tailwind or a competing component framework.
- Do not prioritize artwork, illustrations, decorative backgrounds or visual polish in M0.
- Prioritize story, progression, usability, functionality, stability and playability.

## Local acceptance

See docs/M0_LOCAL_TEST_GUIDE.md and scripts/Test-Installed-Atom.ps1. M0 local acceptance was confirmed by the user on 2026-12-27: the Windows installer works on their machine. The hardening follow-up adds CI coverage for the safety issues identified in the M0 source review.
