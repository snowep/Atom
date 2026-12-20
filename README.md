# Jianghu — A Living Martial World

Local-first deterministic wuxia / murim RPG prototype. Gameplay does not require an AI service.

## Technology

- Next.js App Router, React 19, TypeScript and MUI v9.
- Deterministic game rules and authored story content.
- Local SQLite persistence through Drizzle ORM and `better-sqlite3`.
- Optional Auth.js / Google OAuth and separate PostgreSQL-backed cloud and shared-campaign APIs. These are implementation foundations, not a claim of production-ready multiplayer.

## Current gameplay surface

The application includes character creation, attributes and backgrounds, martial paths, exploration and travel, gathering, cultivation, training, rest, deterministic D20 checks, turn-based combat, conditions, skills, martial manuals, equipment and durability, repairs, herbal crafting, medicine, branching stories, quest chains, NPC relationships, Chronicle, and versioned saves.

The codebase also contains deterministic world-simulation, resource-ecology, quest-condition, quest-graph-validation, lifecycle, rarity/mastery, succession, and world-event persistence foundations. Their end-to-end integration and recovery acceptance are still in progress. A system existing in the engine or database is not automatically a complete player-facing feature.

## Local persistence and recovery

The local game stores versioned save snapshots in SQLite at `data/jianghu.db` by default (override with `JIANGHU_DB_PATH`). Drizzle migrations run on database initialization. SQLite uses WAL, foreign keys, a busy timeout, and a timestamped database backup before pending migrations. Save snapshots include SHA-256 checksums and are retained as a bounded history. JSON export/import remains a portable recovery path.

The world-event log has ordered, idempotent writes and deterministic projection-rebuild foundations. Full write-through integration across every gameplay mutation and restart/recovery acceptance remain open work.

## Run locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. The development launcher includes the user-approved updater. It checks for updates but never pulls automatically. Review the displayed changelog and explicitly choose **Update now** to apply the shown revision. Use `pnpm dev:next` to run Next.js without the updater.

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

## Project status

- **M0/M1:** playable local prototype and core RPG systems exist; target-PC playtest, uninterrupted-loop acceptance, and legacy-save verification remain.
- **M2:** SQLite and deterministic world/event foundations exist; connect all relevant gameplay mutations, projections, replay and recovery.
- **M3:** optional account/cloud/shared-campaign code exists; concurrency, reconnect, authorization and solo/offline acceptance are not complete.
- **M4:** MUI v9 presentation and modular WebP rendering infrastructure exist; bespoke character and scenery artwork is not complete.
- **M5+:** progression depth, world integration, operations and release gates remain future work.

The single source of truth for priorities and acceptance gates is [docs/FOUNDATION_ROADMAP.md](./docs/FOUNDATION_ROADMAP.md). The legacy [docs/ROADMAP.md](./docs/ROADMAP.md) is retained as a historical pointer only.
