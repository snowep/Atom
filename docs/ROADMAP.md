# Jianghu RPG — Development Roadmap

## Product rules

- Original wuxia universe with cultivation, sect politics, personal drama, and webtoon-style story arcs.
- Hybrid play: authored one-shots plus a persistent explorable world.
- Solo and cooperative multiplayer are both product goals.
- No AI Game Master is required. Player actions resolve through authored content, deterministic rules, and explicit choices.
- No AI actions/day quota. Core play is not metered by inference usage.
- Cosmetics and visual identity may be monetized; combat power and progression must not be pay-to-win.
- Develop and validate locally first. Cloud infrastructure is deferred until the local game is playable and stable.

## Milestones

### M0 — Local playable prototype (in progress)
- [x] Replace the old cosmic evolution game entry point with Jianghu.
- [x] Six connected locations and free exploration.
- [x] Character save, local persistence, and Chronicle.
- [x] Three authored branching stories.
- [x] Gathering, cultivation, training, rest, and basic progression.
- [x] Deterministic D20 attribute checks.
- [x] Turn-based combat with attack, guard, retreat, and rewards.
- [x] Unlockable martial techniques.
- [x] Herbal medicine crafting and consumables.
- [x] Quest board with objective progress and deterministic rewards.
- [ ] Local browser playtest and balance pass.\n- [x] MUI App Router SSR cache integration for Next.js 16.\n- [x] In-app semantic version/build revision indicator and update snackbar.\n- [ ] Complete hydration audit across every route and interactive state.

### M1 — Complete deterministic RPG core
- Character attributes, derived stats, skills, and progression curves.
- [x] Equipment slots, purchasable weapons and armor properties.
- [ ] Item durability and expanded equipment sets.
- Martial arts manuals, techniques, skill requirements, and technique loadouts.
- [x] Multiple enemy archetypes with distinct combat profiles and encounter rewards.
- [x] Bleeding status effect with duration, damage ticks, persistence, and UI indicator.
- [ ] Additional conditions and expanded combat states.
- Quest board, quest chains, objective tracking, and reward claiming.
- [x] Versioned local saves with v1-to-v2 migration and regression tests.
- [x] Browser-local save export and validated JSON import.
- [ ] Recovery UI for corrupted saves and cloud backup.
- Expand unit and browser E2E coverage for all core loops.

### M2 — Persistent Jianghu simulation
- World clock and deterministic location events.
- NPC identities, schedules, needs, relationships, memory flags, and faction affiliation.
- Sect and faction reputation, rivalries, territory pressure, and world-state consequences.
- Repeatable non-combat activities: gathering, cultivation, crafting, trade, exploration, and social encounters.
- More authored stories with branching prerequisites and persistent consequences.
- A larger world map with connected regions and discoverable locations.

### M3 — Shared-world multiplayer
- Account system and server-authoritative character saves.
- Shared campaign instances and party membership.
- Players in the same story instance can see and meet one another.
- Presence, invitations, party roles, synchronized scenes, and turn ownership.
- Safe reconnect, conflict resolution, and server-side action validation.
- Solo progression remains supported.

### M4 — Presentation and player identity
- High-quality location art, character portraits, and story presentation.
- Cosmetic outfits, hairstyles, accessories, weapon appearances, emotes, titles, and profile identity.
- Wardrobe and appearance preview; cosmetics do not alter combat statistics.
- Chronicle, character profile, map, quest journal, and social UI refinements.
- Responsive desktop and mobile browser experience.

### M5 — Public beta and sustainable operations
- Free hosting and database deployment after local acceptance.
- Backups, observability, security review, abuse prevention, and moderation tools.
- Free-to-play access to complete core gameplay.
- Cosmetic shop and optional story/content packs; transparent prices and purchase history.
- Payments, entitlement handling, refunds, and inventory delivery.
- Leaderboards and seasonal activities only after fair-play rules are defined.
- Closed beta, balance pass, feedback cycle, then public launch.

## Current implementation checkpoint

The active implementation branch is `feature/wuxia-rpg-local-prototype`. The current draft PR targets `main`. Do not merge or move cloud until the local prototype has been tested and accepted.

Run locally with `pnpm install` and `pnpm dev`. The local updater tracks the currently checked-out branch every 60 seconds. It temporarily stashes tracked and untracked local changes before a fast-forward pull, then reapplies them; if reapplication conflicts, the stash is retained for manual recovery. The in-app version badge shows the current package version and Git revision, and the snackbar offers a reload when the running build changes.
