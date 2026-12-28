# M0 — Foundation Implementation

**Status:** Complete — original M0 acceptance and M0 data-safety hardening passed CI  
**Goal:** An installable local browser application whose server, database, update notification, and CI can be tested before game-content development.

## Deliverables

1. Next.js App Router, React, TypeScript, and MUI v9.
2. MUI App Router cache integration for server-rendered styles.
3. Vanilla MUI components by default; minimal custom CSS.
4. Node.js local server bound to 127.0.0.1.
5. SQLite persistence via better-sqlite3 and Drizzle.
6. Versioned SQLite migrations and isolated test databases.
7. GitHub main-branch update notifications plus a user-initiated Windows installer download flow with SHA-256 verification and interactive installer handoff. No automatic silent installation, Git pull, or in-place executable replacement.
8. Windows NSIS installer with bundled, SHA-256-verified Node.js runtime.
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

The Windows package uses NSIS and includes the official Node.js Windows x64 distribution after SHA-256 verification. It stages the Next.js standalone server, static assets, migration files, build metadata, and local launcher.

Installation target: `%LOCALAPPDATA%\Programs\Atom` by default. The installer does not expose a folder-selection page.

Persistent player data: `%LOCALAPPDATA%\Atom\data`, with separate backup, config, logs, and process-control directories.

On upgrade, the installer stops the existing Atom server first, then replaces only the `app`, `runtime`, and `launcher` directories. It preserves the install root and every other file there, including any data that may be stored under a legacy/custom install location.

On uninstall, NSIS removes Start Menu/Desktop shortcuts, registry entries, `app`, `runtime`, `launcher`, and `Uninstall.exe`. It does not recursively remove the installation root. The root is removed only if it is empty. Player data, backups, configuration, and logs are preserved.

The Windows installer smoke test performs clean installation, starts the existing server, writes a unique marker into SQLite, performs an in-place upgrade, verifies stale app/runtime/launcher files were replaced, restarts Atom and checks that the marker survived, then uninstalls and verifies the database remains. The test refuses to delete an existing Atom installation before its clean-install test.

## Pre-migration backups

Before applying Drizzle migrations to an existing database, Atom compares the latest migration timestamp in `drizzle/meta/_journal.json` with the latest timestamp recorded in `__drizzle_migrations`.

If a migration is pending, Atom creates the configured backup directory and runs SQLite `VACUUM INTO` to produce a standalone, integrity-checked snapshot before Drizzle applies the migration. By default, backups are stored beside the data directory in `%LOCALAPPDATA%\Atom\backups`. `ATOM_BACKUP_DIR` can override the location for tests or managed installations. If the backup cannot be created or verified, application startup stops and the migration is not run.

## Update notification contract

Production builds compare their embedded source commit against the public GitHub `main` commit. If `main` has advanced, Atom checks the completed successful push CI run for that exact commit, reads the main version manifest, and validates the public installer manifest against the same source SHA and version. A newer source commit without a matching public installer is reported as source-ahead, not as an installable update. Unstamped development builds without a real source commit report that the check is not applicable. Network errors and GitHub rate limits are non-fatal.

Atom never performs automatic Git pulls, silent installations, in-place executable replacement, migrations, or rollbacks. The user may explicitly choose **Download & Update**; Atom downloads the published public Windows executable, validates its bounded size and `MZ` header, verifies SHA-256 against the matching manifest, writes the verified bytes to a unique temporary directory, and launches the existing interactive NSIS installer. The installer stops the running app, replaces application-owned directories, preserves player data, and restarts Atom from its Finish page.

See [CLIENT_UPDATER.md](CLIENT_UPDATER.md) for the distribution branch, manifest format, trust model, bootstrap limitation, and verification details.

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
- Clean install, localhost launch, SQLite health, in-place upgrade with save preservation, restart, uninstall and save-data preservation.
- On main, publish the versioned installer and manifest only after all required jobs pass, then verify anonymous public retrieval and matching size/SHA-256/source commit.
- A final CI gate requires every applicable job to succeed.
