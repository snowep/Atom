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
- PR #61 — semantic app version and player-facing changelog; current baseline v0.1.2.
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


## Village-first world simulation — current execution

Priority: complete Willowbank as the first reusable simulation unit before scaling to sub-district, district, province or kingdom.

- [x] Add deterministic village-template instantiation with independent IDs, copied household/resource/authority state and seeded variation.
- [x] Add explicit, validated civil-government, sect and military authority chains; keep martial capability separate from office.
- [x] Add deterministic monthly settlement condition projections for prosperity, public trust, safety, food security, stability and population movement.
- [x] Model first-pass pressure and recovery inputs for corruption, taxation, famine, disease, banditry, sect coercion/attacks, unsafe roads, natural disasters, harvests, trade, leadership, relief and security.
- [x] Connect Willowbank's moon-herb and frost-lotus stocks to the existing seasonal herb ecology engine.
- [x] Add deterministic, bounded harvesting for village herb and fauna stocks; player-action and event-log write-through remain open.
- [x] Validate Willowbank resident IDs against canonical NPC identity, home household and resident status; [ ] persist household membership and life-event changes through the world event log.
- [x] Add first-pass fauna species, habitat suitability, seasonal reproduction, carrying capacity and hunting-pressure effects for Willowbank deer and river fish.
- [ ] Add migration between habitats, predator/prey relationships, disease, domestication, individual animal identities and extinction safeguards.
- [x] Add a deterministic household economy projection for wages, taxation, food needs, relief distribution, rice purchases, consumption and shortages.
- [ ] Complete durable shop inventory and pricing, debt/credit, employer labour demand, household NPC assignment and consumption integration with world events.
- [ ] Persist monthly village reports through the SQLite world-event log and prove identical replay after restart.
- [ ] Add player-facing actions and consequences for local leadership, sect pressure, bandit threats, relief, trade and public works.
- [ ] Add neighboring village travel, shared roads and deterministic spillover of trade, migration, threats and aid.
- [ ] Validate long-running performance and bounded population/resource simulation before creating additional village instances.

Do not expand the world map just to increase settlement count. A village is accepted only when its people, ecology, economy, threats, player actions and save/reload behavior operate as one coherent loop. Only then instantiate more villages and aggregate them into higher administrative levels.


## Versioned execution plan: v0.1.5 through v0.1.10

This release sequence groups the existing M0–M10 foundation work into six player-facing milestones. It does not replace the domain roadmap above; it defines the release order and acceptance evidence. The target is a complete first-region solo experience with a reliable shared-play foundation, not a claim that every long-term world simulation feature is finished.

### v0.1.5 — Core correctness and persistence

- Complete the uninterrupted character progression loop: creation, actions, rewards, class/profession mastery, cultivation and save/reload.
- Distinguish missing saves, damaged snapshots, unsupported save versions and database I/O failures; retain and export rejected data.
- Prove recovery after restart, timestamp-tie determinism, transactional rollback and browser-backup fallback.
- Connect gameplay mutations to durable save snapshots and ordered world-event writes.
- Verify idempotent event writes, deterministic replay, projection rebuild and restart recovery.
- Complete migration, backup, export/import and corruption recovery coverage.
- Correct D20 advantage/disadvantage cancellation and natural-roll behavior against SRD 5.2.1; retain the required CC BY 4.0 attribution.
- Establish asset-independent UI tokens, typography, focus behavior and responsive acceptance; simplify the character workspace and add desktop/mobile WCAG 2.2 AA axe scans.
- Keep the current MUI v9 shell and preserve the current save schema unless a reviewed migration is required.

Acceptance: a character can complete the core progression loop, close the application, reopen it and recover the exact state; corrupted-save and database-outage paths preserve player data; world-event replay is deterministic and idempotent; D20 edge cases and desktop/mobile WCAG 2.2 AA scans pass CI. Implementation complete; formal release follows the version bump and main CI.

### v0.1.6 — World integration and navigation overhaul

- Connect world clock, NPC schedules, faction standing, territory pressure, resource ecology and market state to actual gameplay actions and locations.
- Ensure every meaningful world mutation emits an ordered, idempotent event with actor, scope, tick and source.
- Integrate event history into the Chronicle and relevant location/NPC views.
- Simplify the application header and navigation utilities; keep the persistent desktop sidebar and mobile temporary Drawer.
- Standardize page headers, content widths, primary actions, secondary panels and empty/loading/error states.
- Improve the map as a readable, keyboard-operable route interface without requiring map artwork.

Acceptance: player actions visibly change world state; the changes survive restart and appear in the Chronicle; all primary routes work at desktop and mobile widths without navigation clutter.

### v0.1.7 — First complete campaign

- Deliver one complete, authored Region 1 campaign from character entry through a defined ending.
- Integrate quest prerequisites, conditions, branching, rewards and hidden discoveries into all campaign paths.
- Add NPC quest fallback when an NPC dies, moves, becomes unavailable or changes allegiance.
- Resolve every known blocking softlock in the first campaign.
- Improve story reading, dialogue choices, quest journal and consequence feedback.
- Test a fresh character through the full campaign without developer intervention.

Acceptance: a new player can create a character, complete the campaign, receive rewards, and retain the consequences after restart.

### v0.1.8 — SRD-aligned combat and martial progression

- Use SRD 5.2.1 as the reference for shared D20 mechanics: ability checks, saving throws, attack rolls, proficiency, advantage/disadvantage, AC, initiative, action economy and critical damage.
- Add explicit rule tests for every implemented SRD mechanic and document intentional Jianghu-specific adaptations.
- Integrate attack damage dice, critical-hit dice doubling, armor/equipment defense, conditions and recovery.
- Complete martial technique interactions, enemy intent, positioning, injuries and balance.
- Integrate cultivation breakthroughs, meridian risks, manuals, comprehension and training specializations.
- Redesign combat, dice, equipment and progression UI around turn state, available actions, resources, enemy intent and readable combat history.

Acceptance: combat outcomes are deterministic and reproducible; implemented SRD-derived mechanics match the cited SRD rules; Jianghu-specific mechanics are explicitly identified as original adaptations; all combat state survives save/reload.

### v0.1.9 — Shared-world multiplayer

- Validate account ownership, Google OAuth, cloud character saves and campaign membership.
- Make shared campaign actions server-authoritative and validate every action against current campaign state.
- Define shared-world clock ownership, event ordering, idempotency and conflict handling.
- Complete reconnect, concurrent write, presence, invite, leave and solo/offline fallback tests.
- Add moderation, player reporting, rate limits and audit records before any public beta.
- Redesign party, presence, account, invitation, reconnect and synchronization states for clarity.

Acceptance: multiple players can interact in one shared campaign without duplicated or lost events, unauthorized state changes or save corruption; solo local play remains functional when cloud services are unavailable.

### v0.1.10 — First release candidate and full UX acceptance

- Complete the end-to-end first-region solo campaign and the multiplayer foundation acceptance suite.
- Complete the MUI v9 UI/UX overhaul across World, Map, Stories, Quests, Chronicle, Character, Codex, combat and multiplayer.
- Ensure every screen remains complete and usable with all optional artwork unavailable.
- Verify responsive behavior at 320, 390, 768, 1024 and 1440 CSS pixels.
- Verify keyboard-only operation, focus visibility, accessible names, semantic landmarks, zoom, reduced motion and WCAG 2.2 AA contrast.
- Audit hydration, runtime errors, route behavior, performance, database migrations, updater safety and local recovery.
- Update package version, changelog, save compatibility notes and release metadata only after all v0.1.10 acceptance gates pass.
- Complete a real Windows local playtest and record outstanding blockers before publishing a release candidate.

Acceptance: all required CI checks are green; no known critical gameplay, persistence, security, accessibility or responsive blocker remains; the full first-region campaign is accepted in a real local playtest.

## UI/UX and dependency policy for v0.1.5–v0.1.10

- MUI v9 remains the sole component library. Google Material Design guidance may inform hierarchy, motion, navigation, color and accessibility, but a second component system must not be introduced.
- No page may depend on bespoke artwork, remote image hosts or future assets to communicate its purpose or operate its controls.
- Use MUI theme tokens and semantic component overrides as the single source of truth; avoid duplicated palette values across component styles.
- Prefer existing MUI, React, Next.js and Playwright capabilities before adding packages.
- Add a third-party package only when a specific acceptance requirement cannot be met cleanly with the current stack; pin compatible versions, update the pnpm lockfile, document the reason and test bundle/runtime impact.
- Accessibility automation may use a compatible axe/Playwright integration after its version and lockfile changes are verified. Do not treat automated scans as a substitute for keyboard and screen-reader review.
- Do not introduce Tailwind, shadcn/ui, Material Web, another design system or a second state-management framework.
- Preserve the local-first deterministic game and keep artwork production separate from gameplay acceptance.

## Release execution and merge policy

1. Open focused PRs for independent workstreams and state dependencies explicitly.
2. Parallelize independent implementation and tests; do not parallelize writes to the same files or dependent migrations.
3. Run lint, typecheck, unit tests, all four Playwright shards and production build on the latest PR head.
4. Inspect changed files and latest-head CI results before every merge.
5. Squash merge only when the PR is mergeable and all required checks are green.
6. Rebase or recreate stale branches when main advances; never merge a PR whose validation predates its latest commit.
7. Bump the semantic version and changelog only when the complete release scope is accepted, not for intermediate PRs.
8. Do not mark a release complete solely because its package version string has changed.
