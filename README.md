# Jianghu — A Living Martial World

Local-first deterministic wuxia RPG prototype. No AI service is required for gameplay.

## Current playable slice
- Next.js App Router, React, TypeScript, MUI v9.
- Character, health, stamina, Qi, cultivation, inventory, coins, and reputation.
- Six connected locations with travel and exploration.
- Gathering, cultivation, training, and rest.
- Market herbalist workshop: craft Healing Pills and Qi Pills from gathered ingredients, then consume them to recover.
- Deterministic D20 attribute checks with critical success/failure.
- Turn-based encounters with attack, guard, retreat, stamina costs, persistent combat state, and four enemy archetypes, plus a timed bleeding status effect.
- Martial technique progression: train to unlock Iron Palm and Flowing Step, then equip a technique to change combat behavior.
- Three branching authored stories: The Missing Herbalist, An Invitation to Azure Mountain, and The Moon Shrine Inscription.
- Persistent choices, flags, NPC relationship values, world day, and Chronicle.
- Versioned browser-local save with JSON export/import and v1-to-v2 migration.
- No AI service is required; checks and combat are resolved by deterministic game rules.

## Run locally
```bash
pnpm install
pnpm dev
```
Open http://localhost:3000. The GitHub updater checks the currently checked-out branch after 15 seconds and every 60 seconds thereafter. It temporarily stashes tracked and untracked local changes, fast-forward pulls the current branch, then reapplies the changes. If the reapply conflicts, the stash is retained for manual recovery. Diverged Git history is never overwritten. The in-app version badge shows the package version and current Git revision; a snackbar offers a reload when a new revision is detected. Use `pnpm dev:next` to run Next.js without the updater.

## Checks
```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

No account, cloud database, multiplayer synchronization, payments, or AI integration yet. Saves remain in this browser's local storage.
