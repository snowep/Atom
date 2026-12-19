# Jianghu RPG — Development Roadmap

## Product rules

- Original wuxia universe with cultivation, sect politics, personal drama, and webtoon-style story arcs.
- Hybrid play: authored stories plus a persistent explorable world.
- Solo and cooperative multiplayer are both product goals.
- No AI Game Master and no AI action/day quota. Player actions resolve through authored content and deterministic rules.
- Cosmetics may be monetized; combat power and progression must not be pay-to-win.
- Develop and validate locally first. Cloud infrastructure is deferred until the local game is playable and stable.

## Local database plan

- [x] Local SQLite database at `data/jianghu.db`, stored on the user's PC and excluded from Git.
- [x] Drizzle ORM with `better-sqlite3` behind a server-only repository layer and Next.js Node.js route handlers.
- [x] No database server, cloud account, or internet connection is required for local gameplay.
- [x] Keep the deterministic game engine independent of storage; persist versioned save aggregates transactionally.
- [x] Initial tables: `characters`, `character_saves` (versioned snapshots and SHA-256 checksums), and `chronicle_entries`.
- [x] Enable foreign keys and WAL; create a timestamped backup before pending migrations.
- [x] Retain browser localStorage and JSON export/import as recovery paths; prefer the newest valid save when restoring.
- [ ] The future multiplayer service will use a separate server-hosted database. The local SQLite file is never exposed to clients or reused as a shared database.

Run `pnpm db:migrate` to initialize or apply local database migrations. The database is created automatically when the game first opens.
## Milestones

### M0 — Local playable prototype (in progress)

- [x] Jianghu game replaces the old cosmic evolution prototype.
- [x] Ten connected locations and free exploration.
- [x] Local character save, persistence, and Chronicle.
- [x] Six authored branching stories with prerequisite-gated arcs.
- [x] Gathering, cultivation, training, rest, and basic progression.
- [x] Deterministic D20 attribute checks.
- [x] Turn-based combat with attack, guard, retreat, and rewards.
- [x] Unlockable martial techniques.
- [x] Herbal medicine crafting and consumables.
- [x] Quest board with objective progress and deterministic rewards.
- [x] MUI App Router SSR cache integration for Next.js 16 and MUI v9.
- [x] In-app version indicator, manual update review, changelog modal, and user-approved update flow.
- [x] Branch-aware updater that checks GitHub but never pulls without user approval.
- [ ] Local browser playtest and balance pass.
- [ ] Complete hydration audit across routes and interactive states.
- [ ] Verify manual update review, approval, and local-change recovery on the target Windows PC.
- **Exit gate:** all runtime checks pass and the user confirms the local prototype is playable.

### M1 — Complete deterministic RPG core

**Character creation — merged to main in PR #9**
**Attribute-derived stats — merged to main in PR #10**
- [x] New-character flow before entering the world when no local save exists.
- [x] Character name and identity.
- [x] Three backgrounds with deterministic attribute modifiers.
- [x] Six attributes with a validated six-point allocation budget and live final-stat preview.
- [x] Three martial paths with distinct starting techniques.
- [x] Attribute allocation bounds and invalid input rejection.
- [x] Save schema v3 with v1/v2 backward migration.
- [x] Unit tests for validation, origin modifiers, martial paths, and migration.
- [x] Browser E2E coverage for character creation, background/path selection, and persistence.

**Remaining deterministic RPG systems**
- [x] Seven deterministic skills with XP, increasing level thresholds, level caps, and activity-based progression.
- [x] Derived health, stamina, Qi, combat modifiers, and check modifiers from attributes.
- [x] Equipment durability, broken-item stat loss, and market repairs.
- [x] Expanded weapon and armor sets with distinct combat properties and mastery skills.
- [x] Skill-gated martial manuals, technique requirements, weapon compatibility, and technique loadouts.
- [x] Bleeding, poison, crippled, and exposed conditions with deterministic duration, damage, and combat penalties.
- [x] Three deterministic quest chains with prerequisite gating, activity/story/combat progression, and reward claiming.
- [x] Corrupted-save recovery UI with raw backup export, validated backup import, and explicit reset.
- [x] Add browser E2E coverage for character creation, save persistence, world travel, training, stories, Chronicle, save recovery, and hydration checks.
- [x] Add browser E2E coverage for deterministic combat conditions, quest-chain unlocks, and medicine crafting.
- [x] Browser E2E coverage for quest acceptance, objective progression, and reward claiming.
- [x] Browser E2E coverage for resolving a complete combat encounter through victory.
- [x] Browser E2E coverage for both medicine recipes and inventory delivery.
- [x] Browser E2E coverage for insufficient-ingredient crafting failures without save mutation.

Already implemented:
- [x] Equipment slots, purchasable weapons, and armor properties.
- [x] Multiple enemy archetypes with distinct combat profiles and encounter rewards.
- [x] Bleeding status effect with duration, damage ticks, persistence, and UI indicator.
- [x] Browser-local save export and validated JSON import.

### M2 — Persistent Jianghu simulation

- [x] World clock with day/hour/minute progression and deterministic location events keyed by location, day, and time phase.
- [x] Local SQLite persistence with versioned snapshots, checksums, migration backups, and browser/JSON recovery.
- [x] Seven named NPCs with deterministic time/location schedules, persistent needs, relationship state, memory flags, and faction standing.
- [x] Faction identities, alliances, rivalries, standing, territory pressure, stability, contested regions, deterministic control shifts, and story/combat consequences.
- [x] Repeatable gathering, cultivation, crafting, trade, exploration, and social encounters.
- [x] More authored stories with branching prerequisites and persistent consequences.
- [x] Expanded ten-location world map with connected regions and discoverable locations.

### M3 — Shared-world multiplayer

- [x] Account system with Google OAuth through Auth.js.
- [x] Cloud character-save API with user ownership, SHA-256 integrity checks, and optimistic revision control.
- [x] Server-authoritative gameplay actions for shared campaigns; solo progression remains local-first.
- [x] Shared campaign instances and party membership.
- [x] Players in the same story instance can see and meet one another through the shared party roster and scene.
- [x] Presence, invitations, owner/player/spectator roles, synchronized scenes, and turn ownership.
- [x] Safe reconnect, optimistic conflict resolution, and server-side validation for travel, gathering, training, cultivation, rest, NPC interactions, quests, stories, and combat.
- [x] Solo progression remains supported independently of cloud accounts and shared campaigns.

### M4 — Presentation and player identity

- [x] Original vector location illustrations for all ten locations, used across the world, story, and shared-campaign views.
- [x] Character portrait preview generated from the saved cosmetic appearance.
- [x] Cosmetic outfits, hairstyles, accessories, weapon finishes, emotes, titles, and profile identity.
- [x] Persistent wardrobe ownership and equipped appearance in save schema v14, with migration from v13 and earlier.
- [x] Cosmetic purchases use in-game currency only; cosmetic changes never alter combat statistics or progression.
- [x] Character Studio with live portrait and wardrobe preview.
- [x] Interactive ten-location map that enforces connected travel routes.
- [x] Searchable Chronicle timeline.
- [x] Dedicated quest journal with prerequisite, progress, reward, and claim states.
- [x] Story presentation with location artwork and clearer chapter hierarchy.
- [x] Shared-party roster refinement with character avatars and online/away presence.
- [x] Responsive desktop and mobile layouts for map and character studio, with browser acceptance coverage.

### M5 — Public beta and sustainable operations

- [ ] Free hosting and database deployment after local acceptance.
- [ ] Backups, observability, security review, abuse prevention, and moderation tools.
- [ ] Free-to-play access to complete core gameplay.
- [ ] Cosmetic shop and optional story/content packs with transparent prices.
- [ ] Payments, entitlement handling, refunds, and inventory delivery.
- [ ] Leaderboards and seasonal activities after fair-play rules are defined.
- [ ] Closed beta, balance pass, feedback cycle, then public launch.

## Current implementation checkpoint

- Production/playtest branch: `main`. Keep it stable while the user tests locally.
- Active implementation branch: `main` (M4 is merged; continue from the updated production/playtest branch).
- M0 remains open only for target-PC browser playtest, balance acceptance, hydration verification, and Windows updater/local-change recovery.
- M1 deterministic RPG core and browser acceptance coverage are implemented on `main`.
- M2 persistent Jianghu simulation is implemented on `main`: world clock, ten locations, scheduled NPCs, faction/territory simulation, authored story expansion, and repeatable activities.
- Local SQLite persistence is implemented on `main` with Drizzle, checksummed snapshots, WAL, migration backups, and browser/JSON recovery.
- M3 account identity and shared campaigns are implemented on `main`: Google OAuth, cloud character saves, party membership, invitations, presence, turn ownership, and server-validated actions.
- M4 presentation and player identity (PR #34) are merged into `main`: original location illustrations, portrait and cosmetic wardrobe, interactive map, searchable Chronicle, quest journal, story presentation, party roster refinement, and responsive acceptance tests. PR #34 CI passed all quality gates.
- PR #24 is superseded by the M1 edge-case coverage already present in `tests/e2e/gameplay-edge-cases.spec.ts`; do not merge its stale branch.
- Merge feature work into `main` only after lint, typecheck, unit tests, browser E2E, and production build pass.
- The local SQLite database remains on the user's PC and is never exposed to clients or reused as the shared multiplayer database.

Run locally with `pnpm install` and `pnpm dev`. The updater checks the current branch every 60 seconds and when requested from the UI. It never pulls automatically: the player reviews the changelog and explicitly selects Update now. Local changes are stashed and restored around the approved fast-forward update; if restoration conflicts, the stash is retained for recovery.
