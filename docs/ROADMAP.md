# Jianghu RPG — Development Roadmap

## Product rules

- Original wuxia universe with cultivation, sect politics, personal drama, and webtoon-style story arcs.
- Hybrid play: authored one-shots plus a persistent explorable world.
- Solo and cooperative multiplayer are both product goals.
- No AI Game Master and no AI actions/day quota. Player actions resolve through authored content and deterministic rules.
- Cosmetics may be monetized; combat power and progression must not be pay-to-win.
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
- [x] MUI App Router SSR cache integration for Next.js 16 and MUI v9.
- [x] In-app semantic version/build revision indicator and update snackbar.
- [x] Branch-aware updater with local-change protection and recovery behavior.
- [ ] Local browser playtest and balance pass.
- [ ] Complete hydration audit across every route and interactive state.
- [ ] Verify automatic update behavior on the user's local Windows environment.
- **Exit gate:** all above checks pass; user confirms the local prototype is playable.

### M1 — Complete deterministic RPG core

1. **Character creation — first M1 feature**
   - [ ] New-character creation flow before entering the world.
   - [ ] Character name and identity.
   - [ ] Background/origin with deterministic starting modifiers and authored descriptions.
   - [ ] Starting attribute allocation with validated point budget and clear derived-stat preview.
   - [ ] Starting martial path with distinct starting technique and playstyle.
   - [ ] Preset choices plus manual allocation; no paid/stat advantage.
   - [ ] Save schema migration and backward compatibility for existing v1/v2 saves.
   - [ ] Tests for validation, deterministic starting builds, persistence, and migration.
2. **Character systems**
   - [ ] Character attributes, derived stats, skills, and progression curves.
   - [ ] Item durability and expanded equipment sets.
   - [ ] Martial arts manuals, technique requirements, and technique loadouts.
   - [ ] Additional conditions and expanded combat states.
   - [ ] Quest chains, objective tracking, and reward claiming.
   - [ ] Corrupted-save recovery UI and optional local backup/restore.
   - [ ] Expand unit and browser E2E coverage for all core loops.

Already implemented:
- [x] Equipment slots, purchasable weapons, and armor properties.
- [x] Multiple enemy archetypes with distinct combat profiles and encounter rewards.
- [x] Bleeding status effect with duration, damage ticks, persistence, and UI indicator.
- [x] Versioned local saves with v1-to-v2 migration and regression tests.
- [x] Browser-local save export and validated JSON import.

### M2 — Persistent Jianghu simulation

- [ ] World clock and deterministic location events.
- [ ] NPC identities, schedules, needs, relationships, memory flags, and faction affiliation.
- [ ] Sect and faction reputation, rivalries, territory pressure, and world-state consequences.
- [ ] Repeatable non-combat activities: gathering, cultivation, crafting, trade, exploration, and social encounters.
- [ ] More authored stories with branching prerequisites and persistent consequences.
- [ ] A larger world map with connected regions and discoverable locations.

### M3 — Shared-world multiplayer

- [ ] Account system and server-authoritative character saves.
- [ ] Shared campaign instances and party membership.
- [ ] Players in the same story instance can see and meet one another.
- [ ] Presence, invitations, party roles, synchronized scenes, and turn ownership.
- [ ] Safe reconnect, conflict resolution, and server-side action validation.
- [ ] Solo progression remains supported.

### M4 — Presentation and player identity

- [ ] High-quality location art, character portraits, and story presentation.
- [ ] Cosmetic outfits, hairstyles, accessories, weapon appearances, emotes, titles, and profile identity.
- [ ] Wardrobe and appearance preview; cosmetics do not alter combat statistics.
- [ ] Chronicle, character profile, map, quest journal, and social UI refinements.
- [ ] Responsive desktop and mobile browser experience.

### M5 — Public beta and sustainable operations

- [ ] Free hosting and database deployment after local acceptance.
- [ ] Backups, observability, security review, abuse prevention, and moderation tools.
- [ ] Free-to-play access to complete core gameplay.
- [ ] Cosmetic shop and optional story/content packs; transparent prices and purchase history.
- [ ] Payments, entitlement handling, refunds, and inventory delivery.
- [ ] Leaderboards and seasonal activities only after fair-play rules are defined.
- [ ] Closed beta, balance pass, feedback cycle, then public launch.

## Current implementation checkpoint

- Production branch: `main`.
- Last merged milestone commit: `e31a13a` (Jianghu local RPG prototype and deterministic core engine).
- Active work branch: `feature/m1-character-creation`.
- M0 is not considered complete until the local browser, hydration, balance, and updater exit gates are verified on the target PC.
- Character creation is the first implementation task after M0 acceptance; advanced visual customization remains in M4.

Run locally with `pnpm install` and `pnpm dev`. The updater tracks the currently checked-out branch every 60 seconds. It temporarily stashes tracked and untracked local changes before a fast-forward pull, then reapplies them; if reapplication conflicts, the stash is retained for manual recovery. The in-app version badge shows the current package version and Git revision, and the snackbar offers a reload when the running build changes.
