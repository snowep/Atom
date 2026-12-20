# Atom / Jianghu RPG — Foundation and Release Roadmap

This is the canonical development plan. Update it whenever scope, implementation status, or release gates change. Artwork production is deliberately paced separately and is not a blocker for deterministic gameplay foundations.

## Product invariants

- Original wuxia / murim world; authored narrative plus persistent, deterministic world simulation.
- Solo play and cooperative shared-world play must both remain viable.
- No AI Game Master and no AI action-per-day quota. Content, NPC behavior, event resolution and quest branching are authored or rule-driven.
- Next.js + React + MUI v9 only. Do not downgrade MUI or introduce a second UI framework.
- Local-first development and SQLite saves; cloud services are not required for the local game.
- Player-facing versions use Semantic Versioning and plain-language release notes.
- Cosmetics may be monetized; paid content must not sell combat power or exclusive progression advantage.
- All permanent progression, death, succession and world events must be deterministic, testable and auditable.
- Art assets are a separate gradual workstream; gameplay must remain playable with approved placeholders.

## Current baseline

### M0 — Local playable prototype
Status: implemented foundation; local acceptance remains open.
- [x] Ten connected locations, exploration, authored stories, gathering, cultivation, training, rest and basic progression.
- [x] Deterministic D20 checks and turn-based combat.
- [x] Quest board, crafting, inventory, equipment and Chronicle.
- [x] Local SQLite persistence, versioned saves, checksums, migration backups and browser/JSON recovery.
- [ ] User's Windows PC playtest, balance acceptance and updater/local-change recovery.
- [ ] Full route and interactive-state hydration audit.

### M1 — Deterministic RPG core
Status: core systems implemented; integration gaps remain.
- [x] Attributes, skills, equipment, techniques, combat conditions and authored quest chains.
- [x] Save recovery and gameplay browser coverage.
- [ ] Complete character lifecycle, progression and quest rewards in one uninterrupted play loop.
- [ ] Verify all progression and reward paths against old-save migrations.

### M2 — Persistent Jianghu simulation
Status: simulation foundations implemented; broader game integration remains.
- [x] World clock, scheduled NPCs, faction standing and territorial pressure.
- [x] Deterministic world event reducer and isolated personal / party / regional / global projections.
- [x] Herb ecology foundations and deterministic quest condition / branch evaluation.
- [x] Persist ordered world-event history in local SQLite (PR #79) and rebuild deterministic global/regional projections from the event log (PR #100); write-through integration and recovery acceptance remain open.
- [ ] Connect ecology, market scarcity, NPC mortality and territory events to actual gameplay locations and UI.
- [ ] Add deterministic event replay, audit history and save recovery coverage.

### M3 — Shared-world multiplayer
Status: shared campaign and account foundations exist; production acceptance remains open.
- [x] Google OAuth, cloud character save API, shared campaigns, party membership, presence and server-validated actions.
- [ ] Test reconnect, concurrent writes, ownership boundaries and solo/offline fallback under realistic conditions.
- [ ] Define shared-world clock ownership and event ordering across campaigns.
- [ ] Add moderation, abuse prevention and player reporting before public beta.

### M4 — Presentation and player identity
Status: core presentation foundation merged; actual bespoke raster artwork is a separate gradual track.
- [x] Responsive MUI v9 shell, navigation, map, Chronicle, quest journal and Character Studio.
- [x] Character image framing and layered WebP renderer infrastructure.
- [ ] Populate and QA real modular WebP character assets over time.
- [ ] Populate location/background art over time without blocking gameplay work.
- [ ] Keep character art modular by body, face, hair, outfit, accessory and expression.

### M5 — Character identity and progression foundation
Priority: current workstream.
- [x] Persist selected primary martial class and secondary professions plus basic profession progress values (PR #60). Add configurable class/profession mastery calculation (PR #93); per-path mastery save persistence and UI integration remain open.
- [x] Separate class rarity from cultivation realm, class mastery and profession mastery (PR #84 and #93).
- [x] Support rarity-based class/profession capacity in the global world reducer: Common unlimited, Legendary unique, other limited tiers require authored caps (PR #84). Permanent death releases held path capacity globally (PR #101). Ownership/succession UI remains deferred.
- [ ] Connect authored class/profession unlock conditions to quest, NPC trust, skills, cultivation, faction and discovery facts.
- [ ] Complete character creation, progression UI, migration and deterministic test coverage.
- [ ] Implement sect membership/ranks and faction rank ladders as independent affiliations.

### M6 — Character lifecycle, calendar and mortality
Priority: after progression profile persistence is stable.
- [x] Define deterministic calendar conversion at 3x real elapsed time, age calculation and life stages (PR #86).
- [x] Convert real elapsed milliseconds to game minutes at 3x using integer arithmetic and fractional carry (PR #86); live/offline clock integration remains open.
- [x] Add domain rules for life stages, sickness/treatment, natural death, combat death saves and stabilization (PR #86 and #95); save/UI integration remains open.
- [x] Resolve old-age and fatal-sickness natural death as explicit lifecycle states (PR #86); persistence/Chronicle integration remains open.
- [x] Combat death-saving state machine: three failures cause permanent death; three successes stabilize the character until revived (PR #86 and #95).
- [ ] Permanent death closes the character's active journey, records a Chronicle / memorial event, and starts a new character at the beginning.
- [x] Natural death of a legendary-class holder immediately emits a successor-quest availability event (PR #86 and #96).
- [x] Successor quest completion returns the “Descendant of [Legendary Class]” reward key. Full unique title ownership/UI remains deferred (PR #96).
- [ ] Define offline-time policy, pause behavior and anti-time-manipulation safeguards before aging is connected to real elapsed time.
- [ ] Ensure character age, disease, death, quest availability and world events persist and migrate safely.

### M7 — Quest, NPC and world integration
- [ ] Integrate deterministic quest condition and branching engine into all authored campaign and NPC quest paths.
- [ ] Secret quest giver discovery, quest chains, cross-region prerequisites and hidden class rewards.
- [ ] NPC schedules, relationships, trust, skills, inventory, knowledge, sickness, aging and mortality.
- [ ] Quest fallback rules for dead / missing NPCs and changed faction control; no unresolvable softlocks.
- [ ] Shared-world consequences across campaigns, parties, factions, markets, resources and locations.
- [ ] World-event audit trail with source event, actor, scope, tick, before/after state and replay validation.

### M8 — Gameplay depth and economy
- [ ] Combat depth: technique interactions, enemy intent, positioning, injuries, recovery and balance.
- [ ] Cultivation breakthroughs, meridian risks, manuals, comprehension and training specializations.
- [ ] Profession gameplay: medicine, blacksmithing, alchemy, herbalism, merchant trade, cooking, inscription, formations and other crafts.
- [ ] Gathering, crafting, market scarcity, supply chains and regional economic consequences.
- [ ] Exploration: hidden areas, environmental clues, discoveries, traps, travel hazards and secret encounters.
- [ ] Tournaments, duels, sect governance, reputation, rumors and martial knowledge systems.
- [ ] Keep every system deterministic, content-authored and testable.

### M9 — Admin, persistence and operations
- [ ] Authenticated read-only audit API for player progression, quest history, NPC state, world events and campaign state.
- [ ] Authorized write operations with validation, immutable audit records and role checks.
- [ ] Local SQLite backup/restore, migration validation and corruption recovery acceptance.
- [ ] Separate cloud database and migration strategy; no direct database exposure to clients or unrestricted assistant access.
- [ ] Observability, security review, rate limits, moderation, privacy and data-retention policies.

### M10 — 1.0 release acceptance
Release only when all are true:
- [ ] A new player can create, progress, save, recover and permanently lose a character without corrupting the world.
- [ ] Primary class, secondary professions, cultivation, sect and faction progression work end to end.
- [ ] Natural and combat death resolve correctly, including Chronicle and successor quest triggers.
- [ ] Main story, secret quest chains, NPCs and world simulation have no known blocking softlocks.
- [ ] Local persistence, migrations, backups and recovery pass acceptance tests.
- [ ] Solo play is complete; shared play passes reconnect, concurrency and authorization tests.
- [ ] Mobile and desktop UX, accessibility, hydration, performance and security pass release review.
- [ ] Updater, semantic versioning and player changelog are reliable.
- [ ] User accepts the local playtest and release candidate.

## Release policy

- Patch: compatible fixes, balance changes, small content additions and UI polish.
- Minor: substantial new systems or playable content.
- 1.0.0: only after every M10 acceptance gate passes; no date-based or feature-count trigger.
- Every release must include player-readable changelog notes and explicit save compatibility information.

## Execution rules

1. Work on isolated feature branches and open focused PRs; avoid giant cross-system changes.
2. PRs may be stacked when a feature depends on another unmerged foundation. Record the base dependency in the PR body.
3. Run lint, typecheck, unit tests, browser E2E and production build. Fix failures on the owning PR.
4. Merge only after the latest head SHA is verified and all required checks are green.
5. Update this roadmap and related GitHub issues whenever scope or status changes.
6. Do not claim placeholder image slots are finished artwork.
7. Keep MUI v9 and existing app architecture intact.


## Current implementation references

Merged foundations:
- PR #61 — semantic app version and player-facing changelog; current baseline v0.1.1.
- PR #60 — persisted player class, profession, sect, faction and cultivation selections.
- PR #79 — durable ordered world-event log in local SQLite with replay cursors and idempotent retries.
- PR #84 — global rarity capacity enforcement for class/profession holders, including legendary uniqueness.
- PR #86 and #95 — calendar, aging, natural/combat mortality and stabilized state domain foundations.
- PR #93 — configurable class/profession mastery progression.
- PR #96 — immediate natural-death successor quest projection and Descendant reward.
- PR #62 — canonical roadmap; PR #85 and #90 — roadmap progress updates.

## Repository truth and execution policy (reviewed 2026-12-20)

The repository contains substantial domain and persistence foundations, but the existence of a module, endpoint, migration, test file, or merged PR is not evidence that the full player journey works. Status labels in this document mean:

- **Implemented foundation:** code and focused tests exist.
- **Integrated:** the feature is connected to the real gameplay/save/world path.
- **Accepted:** end-to-end acceptance has passed on the supported local runtime and, where relevant, the target Windows PC.
- **Future:** deliberately deferred; not a current implementation target.

Current truthful status:

- **M0/M1:** a local playable slice and core RPG systems exist. The remaining gate is a complete uninterrupted player loop, target-PC playtest, old-save migration verification, updater recovery, and balance acceptance.
- **M2:** SQLite save persistence, ordered world-event storage, deterministic world-state replay, ecology and quest condition foundations exist. Not every gameplay mutation is yet proven to write through to the event log and recover into the same player-visible state after restart.
- **M3:** Auth.js/Google OAuth, cloud character endpoints and shared-campaign routes exist in source. They are not accepted as production multiplayer until authorization boundaries, concurrent writes, reconnect, event ordering, and offline/solo fallback are exercised end to end. Cloud is not a blocker for local play.
- **M4:** MUI v9 shell and WebP compositing infrastructure exist. The WebP art manifest is not a finished character/scenery asset library; artwork remains a separate gradual workstream.
- **M5/M6:** rarity, mastery, lifecycle, mortality and succession domain foundations exist. Save integration, Chronicle/UI behavior and full journey acceptance remain incomplete.
- **M7+:** quest/NPC/world integration, deeper professions/economy, operations and release acceptance remain future/integration work.

### Immediate execution order

1. **P0 — Repository truth and safety:** this roadmap is canonical; remove contradictory status claims from secondary docs; keep CI mandatory; preserve local saves and migrations; add a committed pnpm lockfile and frozen CI installs (Issue #107); recover safely from a corrupt newest SQLite snapshot without discarding older valid saves (Issue #108).
2. **P1 — Save and lifecycle integration:** verify create/load/save/restart/export/import/migration/recovery; connect calendar, aging, sickness, combat death, permanent retirement, Chronicle and succession to persisted player state.
3. **P2 — One complete campaign:** validate actual authored quest graphs, NPC availability/death fallbacks, rewards and hidden-chain prerequisites; prove no blocking softlocks.
4. **P3 — World-event write-through:** prove one real player action updates its domain state, persists a sequenced event, rebuilds the same projection after restart, and is visible in the correct scope. Expand only after this acceptance path works.
5. **P4 — Local release acceptance:** Windows playtest, updater/local-change recovery, mobile/desktop, hydration, accessibility, performance and balance.

### Explicitly deferred (retain as future backlog)

- Transcendence and Immortal Realm (Issue #105): retain the design contract; do not implement until mortal cultivation and save/lifecycle integration are accepted.
- Broad martial-arts/cultivation expansion: retain the proposed design; first integrate current progression persistence and build one coherent primary/secondary art loop.
- Large catalogue expansion for classes, jobs, sects, factions, herbs and NPCs: no bulk content expansion until each category has working unlock, interaction, persistence and quest integration.
- Full title ownership UI, large shared-world infrastructure, matchmaking, leaderboards, monetization, payments, public launch and admin write APIs.
- Bespoke WebP art production: continue gradually without blocking deterministic gameplay.
- New UI redesign: keep the existing MUI v9 hybrid/balanced direction stable.

### Engineering guardrails

- One canonical roadmap: `docs/FOUNDATION_ROADMAP.md`. Root `ROADMAP.md` points here; `docs/ROADMAP.md` is a historical pointer.
- Local SQLite is the source of truth for local play. PostgreSQL/cloud is a separate future deployment boundary; never share the local database file with clients.
- Domain rules remain deterministic and independent of persistence/UI. Persistence adapters validate input and preserve transaction boundaries.
- Persisted events require stable IDs, monotonic sequence, explicit scope, actor, tick and immutable payload. Replays must be deterministic and idempotent.
- Save schema changes require forward migration tests, backup-before-migration, checksum validation and JSON recovery coverage.
- Never silently discard player data. Corrupt or unsupported saves must be recoverable or explicitly reset by the player; retain raw corrupt data and test fallback to prior valid snapshots (Issue #108).
- Keep server-only database and privileged cloud operations out of client bundles. Validate ownership and authorization at every cloud route.
- Keep MUI v9; do not add a second UI framework or replace the app architecture with a rewrite.
- Commit the pnpm lockfile and use frozen installs in CI; dependency resolution must not drift silently (Issue #107).
- Every PR must pass lint, typecheck, unit tests, browser E2E and production build. Merge only after checking the exact latest PR head SHA and all required checks.
- A feature is not marked accepted from unit tests alone; acceptance must cover the real player path and persisted state.

The GitHub issue backlog is tracked in issues #63–#73. Keep these issues aligned with this document as PRs merge. The repository integration exposes issue and PR management, but not GitHub Projects V2 board editing; the issues are therefore maintained as the Kanban-ready backlog.

## Narrative Excellence & Living Jianghu — Issue #109

Priority: staged implementation after core persistence acceptance. Initial deterministic domain foundations are being developed in PR #110.

- [x] Define narrative scales (Encounter, Personal, Faction, Regional Saga, Jianghu Legend) independently from N1–N5 narrative quality.
- [x] Define cinematic story acceptance criteria: emotional investment, foreshadowing/payoff, moral ambiguity, escalation, consequences, set pieces, atmosphere and aftermath.
- [x] Add an enriched canonical NPC narrative profile registry for all runtime NPC IDs.
- [x] Add an initial contextual dialogue resolver using authored topics, intents, relationship state and known facts.
- [x] Add deterministic free activities: reading, observation, local object pickup, wildlife interaction, hunting, fishing, practice, meditation, camping and following scheduled NPCs.
- [x] Expose dialogue and free activities through the campaign action parser/runner.
- [ ] Complete story-by-story N1–N5 grading, continuity audit and consequence coverage.
- [ ] Replace generic dialogue fallbacks with authored, character-specific topic/intent branches.
- [ ] Integrate all NPC schedule, after-flag, needs, goals, mortality and faction changes into deterministic world ticks and persisted event replay.
- [ ] Add NPC knowledge propagation and cross-campaign continuity rules.
- [ ] Add dedicated survival inventory (meat, hide, bone, fish, cooking and tools); current activity prototype records hunting/fishing tallies in the generic progress map.
- [ ] Integrate player-facing activity and dialogue UI; campaign API parser/runner support alone is not a finished player-facing feature.
- [ ] Add cinematic scene presentation and authored scene-beat tooling.
- [ ] Verify all new state transitions through local SQLite save/restart/replay and multiplayer ownership tests before acceptance.

See [NARRATIVE_EXCELLENCE.md](./NARRATIVE_EXCELLENCE.md) for the full narrative contract and current implementation boundaries.


## Cross-cultural connected Jianghu and generational society — approved direction

### World structure and regional progression

The product is one connected martial world spanning multiple distinct regions and kingdoms. Regional cultures may draw inspiration from Chinese, Korean and Japanese martial-fiction traditions, alongside original cultures. They must not be flattened into a single interchangeable aesthetic or treated as direct historical simulations.

- [x] Record the approved product direction: one connected world with multiple culturally distinct regions.
- [x] Record the progression invariant: starting-region stories and local rewards may differ, but core progression rules and reward standards remain common.
- [ ] Define a canonical world/region/kingdom data model with stable IDs, borders, travel links, calendars, trade routes and regional ownership.
- [ ] Define starting-region selection as a character-origin choice that selects an authored opening and local context, not a separate campaign or progression track.
- [ ] Ensure travel allows characters and parties to move between regions with persistent identity, inventory, quest history and relationships.
- [ ] Define shared reward equivalence and progression normalization across regional opening stories; regional flavor and opportunity can differ without creating a mandatory best start.
- [ ] Add cross-region quest prerequisites, NPC migration, trade, faction diplomacy and shared world-event scopes.
- [ ] Keep later regions as data/content expansion; do not build them before Region 1 has a complete playable vertical slice.

### Region 1 delivery boundary

Current focus: the existing first-region footprint anchored by Willowbank / Azure Mountain and its already-authored connected locations.

- [ ] Audit the canonical location, settlement, faction, sect and NPC registries before adding new names or geography.
- [ ] Complete Region 1's core loop: character origin, local introduction, exploration, NPC relationships, quest chain, progression, reward, save/reload and a meaningful regional consequence.
- [ ] Establish representative families, occupations, schools/sect links, local trade and resource flows in Region 1.
- [ ] Keep Region 1 data compatible with future regional travel and shared-world identities.
- [ ] Do not populate all 12 major sects or 12–24 minor schools as empty catalogues; author them where they have actual territory, people, story and gameplay.

### NPC identity, relationships and genealogy

Target: NPCs become persistent simulated people rather than disposable dialogue records.

- [ ] Extend canonical NPC records with stable identity, full name, age/birth date, origin, household, occupation, affiliations, cultivation, personality, motivations, knowledge and life status.
- [ ] Add explicit family relationships: biological/adoptive parents, children, siblings, spouses, guardians and lineage links. Model relationships by stable NPC/player IDs, not copied display names.
- [ ] Add a family-tree query/projection that can show ancestors, descendants and collateral relatives without duplicating the source of truth.
- [ ] Add deterministic relationship state and life events: courtship, marriage, separation, adoption, birth, education, apprenticeship, migration, illness, death and succession.
- [ ] Support NPC-to-NPC marriage and family formation first; design the same relationship contract to later support player-to-NPC and player-to-player relationships.
- [ ] Support children progressing through life stages, education, apprenticeship, sect admission, professions and adult independence.
- [ ] Connect inheritance to property, businesses, techniques, titles, reputation, debts and succession rules.
- [ ] Define consent, age-appropriate life-stage boundaries, eligibility, kinship restrictions and deterministic conflict handling before romance/marriage becomes player-facing.
- [ ] Add event history so family changes are explainable, reversible only through explicit game rules, and recoverable after save reload.

### Population and generational simulation

- [ ] Build deterministic population rules for birth, ageing, migration, household formation, education, employment and mortality.
- [ ] Ensure simulation advances through the shared world clock and does not require every NPC to run an expensive per-frame update.
- [ ] Use scheduled/aggregated ticks and event-driven updates so performance remains bounded as families and populations grow.
- [ ] Preserve causal ordering and stable event IDs across local save/reload and eventual shared-world execution.
- [ ] Add population caps, lifecycle pacing, migration rules and background simulation budgets to prevent unbounded entity growth.
- [ ] Test long-run determinism, save/reload equivalence, family-link integrity, orphan/guardian handling, inheritance conflicts and multiplayer consistency.

### Living regional economy

- [ ] Connect households, NPC occupations, businesses, production, consumption, wages, trade routes, storage and prices.
- [ ] Model supply/demand and regional scarcity using bounded deterministic rules, not unbounded resource generation.
- [ ] Allow family businesses and property to transfer through inheritance or explicit succession.
- [ ] Connect sects, factions, markets and territory changes to regional economic consequences.
- [ ] Make economic changes visible through NPC dialogue, market prices, rumours, quests and world events.
- [ ] Verify that economy simulation is persistent, replayable and performant under long-running world progression.

### Delivery sequence and acceptance

1. Finish and validate the Region 1 narrative/activity vertical slice and its save/reload behavior.
2. Audit and normalize canonical NPC identities, names, ages, origins, roles and existing relationship facts.
3. Add the genealogy and relationship domain model with NPC-to-NPC relationships and event persistence.
4. Add a small tested NPC family cohort in Region 1; demonstrate marriage, child birth, ageing and education progression in deterministic simulation.
5. Connect one child/descendant path to apprenticeship or sect admission and one inheritance/succession path.
6. Expand the simulation to household occupations and a small regional economy.
7. Only then enable player relationships and expand population scale.
8. Add further regions as content/data packages connected to the same world and progression contracts.

Acceptance requires deterministic tests, persistence and restart coverage, bounded simulation performance, no broken family references, and a player-visible Region 1 journey. Merely defining schemas or displaying a family tree does not count as a completed generational system.

## Tabletop-style play layer

The wuxia setting uses a recognizable tabletop resolution model without changing its authored setting, cultivation realms, sects or professions.

- [x] Add the six ability scores and modifiers, level-based proficiency bonus, all 18 standard skill mappings, and expertise.
- [x] Add deterministic d20 ability checks, skill checks and saving throws with normal, advantage and disadvantage modes.
- [x] Add attack rolls against armor class, natural-20 critical hits, natural-1 misses and deterministic dice-expression damage.
- [x] Add initiative ordering with stable tie-breaking.
- [x] Add turn-resource budgets for action, bonus action, reaction and movement.
- [x] Integrate skill checks into the player-facing world action panel, including selectable skill, DC, advantage/disadvantage and animated multi-die results; map existing character attributes and mastery without changing the save schema.
- [ ] Integrate attack rolls, initiative and action budgets into the existing encounter flow and character sheet.
- [ ] Add encounter rounds with multiple allies/enemies, declared target selection, technique costs, conditions, cover, range and opportunity reactions.
- [ ] Add exploration/social encounter prompts using skill checks and authored DCs, with persistent outcomes and quest/world consequences.
- [ ] Add party formation, shared initiative, help actions, short/long rests and campaign-ready encounter rewards.
- [ ] Verify tabletop rules against existing save migration, deterministic replay and multiplayer authority before acceptance.

The rules module is a tested domain foundation. The existing combat implementation is still a simpler one-player exchange and must not be described as a completed tabletop encounter system until the integration items above pass player-path acceptance.

