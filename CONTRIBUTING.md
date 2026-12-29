# Contributing to Atom

## Project constraints

- Use Next.js App Router, React, TypeScript, and MUI v9. Do not downgrade MUI.
- Keep gameplay authoritative on the local Node.js server.
- Keep rules and deterministic simulation logic separate from persistence and UI.
- Use SQLite with Drizzle migrations. Migrations must be additive, tested, and compatible with existing saves.
- Validate API input with Zod and bound user-controlled input.
- Preserve local player data during upgrades and uninstall.
- Do not add mandatory cloud services, external AI inference, or Electron/Tauri wrappers.

## Development setup

1. Install the Node.js and pnpm versions declared in `package.json`.
2. Clone the repository and install the lockfile-pinned dependencies with `pnpm install --frozen-lockfile`.
3. Run `pnpm db:migrate` to apply local migrations.
4. Run `pnpm dev` to start the local application.

## Required checks

Before opening a pull request, run:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test:unit`
- `pnpm test:integration`
- `pnpm build`

Changes affecting browser behavior must include relevant Playwright coverage. Changes affecting SQLite schema or persistence must include migration and restart/persistence tests. Installer changes must preserve existing user data and pass the Windows installer smoke test.

## Pull requests

- Use a focused branch and a descriptive commit/PR title.
- Explain behavior changes, migration impact, and backward-compatibility considerations.
- Add or update tests and documentation with the implementation.
- Do not mark checks as passed unless CI reports success.
- Merge only after all required CI checks pass and the PR head is confirmed current.
