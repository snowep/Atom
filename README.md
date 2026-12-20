# Atom — Jianghu: A Living Martial World

Atom is a web-based wuxia / murim role-playing game about building a life in a connected martial world. Players create a character, explore settlements and wilderness, cultivate martial abilities, train, gather resources, meet NPCs, pursue branching stories and make choices that shape their journey.

The long-term world is designed to span multiple culturally distinct regions inspired by the wider East Asian martial-fiction tradition. A player will choose a starting region, experience a region-specific opening, and later travel across the same connected world. Regional stories may differ, while the underlying progression rules and reward standards remain shared. The current development focus is the first playable region, not a simultaneous launch of every region.

Atom is local-first and deterministic: authored stories and rule-based simulation drive the game; an AI Game Master is not required. The intended living-world scope includes persistent NPCs, relationships, families, generations, sects, professions, trade and changing regional conditions. These are staged development goals, not all completed player-facing features.

## Technology

- Next.js App Router, React 19, TypeScript and MUI v9.
- Deterministic game rules and authored story content.
- Local SQLite persistence through Drizzle ORM and `better-sqlite3`.
- Optional Auth.js / Google OAuth and separate PostgreSQL-backed cloud and shared-campaign APIs. These are implementation foundations, not a claim of production-ready multiplayer.

## Game direction

- **One connected world:** distinct regional cultures, histories and martial traditions share geography, travel, trade, politics and world events.
- **Different beginnings, shared progression:** starting-region choice changes the opening story and local opportunities, not the core progression or reward balance.
- **Persistent people:** NPCs are intended to have identities, histories, relationships, families and lifecycles. Future generational play will allow marriages, children, education, sect admission, careers, inheritance and succession.
- **A changing Jianghu:** the target simulation connects resources, markets, factions, territories, NPC lives and player actions through deterministic world rules.
- **One player and shared play:** solo play remains viable; cooperative shared-world play is a separate integration and acceptance track.

The generational society, full cross-region travel, and complete economy are roadmap goals. They should not be mistaken for finished features.

## Current gameplay surface

The application includes character creation, attributes and backgrounds, martial paths, exploration and travel, gathering, cultivation, training, rest, deterministic D20 checks, turn-based combat, conditions, skills, martial manuals, equipment and durability, repairs, herbal crafting, medicine, branching stories, quest chains, NPC relationships, Chronicle, and versioned saves.

The codebase also contains deterministic NPC narrative profiles, contextual dialogue, free Jianghu activities, authored story-graph audits, world-simulation, resource-ecology, quest-condition, quest-graph-validation, lifecycle, rarity/mastery, succession, and world-event persistence foundations. Their end-to-end integration and recovery acceptance are still in progress. A system existing in the engine or database is not automatically a complete player-facing feature.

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


## Development focus

The immediate content focus is **Region 1**, using the existing Willowbank / Azure Mountain setting and its connected locations. Cross-cultural region selection, inter-region travel and common progression are architectural requirements for later regions; they do not expand the current playable map prematurely.

The NPC roadmap first establishes a reliable canonical identity and relationship model, then adds family links and life events, and only after persistence and simulation tests are sound expands into marriage, children, education, sect/career progression, inheritance and multigenerational family trees. Population and economic changes must be deterministic, persisted and auditable.

See [docs/FOUNDATION_ROADMAP.md](./docs/FOUNDATION_ROADMAP.md) for implementation status, sequencing and acceptance gates.
