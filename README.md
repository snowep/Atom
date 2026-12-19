# Jianghu — A Living Martial World

Local-first deterministic wuxia RPG prototype. No AI service is required for gameplay.

## Current playable slice

- Next.js App Router, React, TypeScript, and MUI v9.
- Character creation with backgrounds, attributes, and martial paths.
- Six connected locations with free travel and exploration.
- Gathering, cultivation, training, rest, and deterministic D20 checks.
- Turn-based combat with four enemy archetypes, attack, guard, retreat, equipment wear, and rewards.
- Bleeding, poison, crippled, and exposed combat conditions with deterministic durations and penalties.
- Skills with XP progression, weapon mastery, purchasable martial manuals, and technique requirements.
- Weapons, armor, durability, repairs, herbal crafting, and consumable medicine.
- Three branching authored stories with persistent choices, flags, NPC relationships, and Chronicle.
- Quest chains with prerequisites, story/combat objectives, and story-dependent branching rewards.
- Versioned local save with JSON export/import and migrations through save schema v9.
- Corrupted-save recovery that preserves unreadable data and supports backup import or explicit reset.
- No account, cloud database, multiplayer synchronization, or AI integration yet.

## Local data storage

The current playtest stores its save in this browser's local storage. Before M2 persistent-world simulation, the planned local database is SQLite (`data/jianghu.db`) through Drizzle ORM and `better-sqlite3`, hosted by the local Next.js Node process. It will remain offline and local; the deterministic game engine will not depend on the database implementation.

The initial database will store character identity, versioned save snapshots, and queryable Chronicle entries. Inventory, skills, equipment, quests, and relationships will remain inside the versioned save aggregate initially. SQL migrations will be committed, backups created before migrations, and JSON export/import retained as a portable recovery path. The later multiplayer service will use a separate server-hosted database.

## Run locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. The GitHub updater checks the currently checked-out branch after 15 seconds and every 60 seconds thereafter. It temporarily stashes tracked and untracked local changes, fast-forward pulls the current branch, then reapplies the changes. If reapplication conflicts, the stash is retained for manual recovery. Diverged Git history is never overwritten. The in-app version badge shows the package version and current Git revision; a snackbar offers a reload when a new revision is detected. Use `pnpm dev:next` to run Next.js without the updater.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
