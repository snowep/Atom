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

## v0.2.0.1 — Procedural loading artwork (release candidate)

A focused presentation hotfix on top of v0.2.0. All scene artwork is painted from TypeScript Canvas primitives using the same local pixel-art approach as the Jianghu location scenes.

- [x] Add a 320×120 pixel-art loading scene with layered mountains, moonlit dusk sky, river reflections, monastery, bridge, bamboo, pines and a lone traveler.
- [x] Add restrained drifting-mist and lantern animation; respect `prefers-reduced-motion`.
- [x] Replace the saved-journey restore skeleton with the new artwork and accessible loading status.
- [x] Add painter tests for layered output, fixed-phase determinism and animation-phase changes.
- [x] Add the loading artwork suite to the standard unit-test command.
- [x] Set the player-facing app version to `0.2.0.1`; preserve the three-part package version and existing save format.
- [ ] Pass lint, typecheck, unit tests, all four browser E2E shards and production build on the exact release PR head.
- [ ] Merge the release PR and publish the `v0.2.0.1` tag only after all release gates pass.

No save migration, gameplay rule, character creator portrait or external image dependency is introduced.

## v0.2.0 delivery track — merged to main

The v0.2.0 release was squash-merged into [main in PR #210](https://github.com/snowep/Atom/pull/210) at commit `016981f`. The exact release head passed lint, typecheck, unit tests, all four browser E2E shards and production build.

- [x] Add a persisted living-world clock to save format v17, with persistent actor state, fractional carry and bounded catch-up batches.
- [x] Process offline elapsed time before restoring player input; replay due events idempotently on resume.
- [x] Apply hostile damage every ten real minutes during an unattended combat encounter; valid player actions reset the timer.
- [x] Generalize autonomous decisions across the canonical NPC catalogue, monster archetypes, faction agents and wildlife groups.
- [x] Resolve movement, rest, foraging, social interaction, local predation, settlement attacks, injuries, deaths and flight through seeded probability rolls based on actor traits, needs, relationships and local conditions.
- [x] Make dependent NPC reactions conditional on relationship thresholds and probability checks; the Iron-Tusk Boar King is one sample actor, not a guaranteed scene.
- [x] Connect persistent actor life, presence and location state to the nearby-NPC list; record material consequences in the Chronicle.
- [x] Add native Web Audio preferences, mute/volume controls, UI/dice cues, and procedural location/combat ambience.
- [x] Add persistent desktop navigation, seven mobile tabs, a contextual right rail, collapsible mobile details, and a narrative-width constraint.
- [x] Replace the single quest-summary view with a quest board showing prerequisites, acceptance, objective progress and reward claiming.
- [x] Render the authored Willowbank aftermath as the World dashboard when the Boar King attack branch is active; link directly to the consequence story.
- [x] Add Markdown memorial export to Chronicle and a narrow desktop topic rail / responsive tab index to Codex.
- [x] Keep combat status visible in the global status bar and prevent navigation into unrelated views while a turn-based encounter is active.
- [x] Complete full gameplay regression, accessibility, migration, E2E and production-build checks on the final v0.2.0 head.
- [ ] Resolve final PR #210 review findings: single scheduler cursor advancement, bounded/indexed living-world event ledger, reduced-motion preference in all environments, and explicit Codex tab-panel relationships.
- [ ] Complete final Impeccable audit-and-critique and Ponytail review on the exact green PR head before package version/tag finalization.

## ML policy workstream — ML-01 completed and merged

The deterministic simulation remains authoritative. ML policies may rank legal NPC actions from actor-local observations; they cannot author effects, mutate world state or replace authored NPC dialogue.

- [x] Define typed actor-local observations and legal candidate action contracts.
- [x] Add a deterministic utility baseline with stable, explainable ranking and whole-decision fallback for invalid or unavailable inference.
- [x] Integrate policy ranking into the autonomous local-predator attack/avoid decision path.
- [x] Persist bounded decision traces with policy version, observation fingerprint, actor-known facts, goals, legal candidates, scores and selection.
- [x] Preserve save compatibility when traces are absent; discard malformed trace entries on restoration.
- [x] Test deterministic fingerprints, actor-specific preferences, legal-action constraints, fallback behavior, private-knowledge boundaries and quest-independent NPC schedules.
- [x] Pass the full CI gate on the mainline ML implementation PR; merged in [PR #212](https://github.com/snowep/Atom/pull/212) at commit `dfd74ed`.

Tracking: [ML-01 issue #211](https://github.com/snowep/Atom/issues/211) · [implementation PR #212](https://github.com/snowep/Atom/pull/212).

Follow-on milestones: ML-02 accelerated headless simulation and trace export; ML-03 imitation-trained shared policy and offline evaluation; ML-04 audited multi-agent RL; ML-05 versioned ONNX inference.

## ML-02 — Headless NPC Simulation and Trace Export (in progress)

Build a reproducible dataset pipeline using the production living-world reducer. It is a developer tool only; it does not run in the player's live game session.

- [x] Export the canonical NPC, faction-agent and wildlife actor seed factory for reuse by simulations.
- [x] Add isolated, seeded headless episodes driven by `advanceLivingWorld` in accelerated half-hour steps.
- [x] Capture policy traces incrementally before the 512-entry world trace buffer rolls over.
- [x] Define versioned JSONL decision and episode-summary records with seed and episode provenance.
- [x] Add a stdout-only CLI with validation for episode count, day horizon, unsigned 32-bit seed and JSONL format.
- [x] Add regressions for deterministic replay, seed separation, actor ID validation, actor-local dataset provenance and trace capture beyond 512 rows.
- [ ] Pass lint, typecheck, unit tests, all E2E shards and production build on the exact ML-02 PR head.

Tracking: [ML-02 issue #214](https://github.com/snowep/Atom/issues/214).

## Procedural pixel-art asset workstream — complete

This workstream advances independently of simulation and UI implementation. All current assets are drawn with TypeScript Canvas primitives; no remote images or external image files are required.

- [x] Add deterministic 320×120 location scenes for all ten Jianghu places.
- [x] Add reusable pixel creature sprites: Iron-Tusk Boar, Shadow Wolf, Cave Bat and Jade Crane.
- [x] Add reusable foreground props: herb patch, training dummy, ore vein, stone lantern, market crates and spirit lotus.
- [x] Place the new creature and prop assets in nine location scenes.
- [x] Pass lint, typecheck, unit tests, all four browser E2E shards and production build on the exact mainline asset PR head; merged in [PR #213](https://github.com/snowep/Atom/pull/213) at commit `1579644`.

Tracking: [merged asset PR #213](https://github.com/snowep/Atom/pull/213).

## Future gameplay systems backlog

These are recorded future improvements, not part of the current v0.2.0 release scope. Implement them as separate, testable slices after the current living-world release gates are stable. The order below is the default implementation priority; it can be adjusted when playtest evidence justifies a change.

### F1 — Circadian rhythm
Priority: first / low implementation overhead.

Reuse the existing `save.hour` and `worldPhase()` model to make time of day affect the world consistently:
- Gate NPC availability, dialogue, services and shop opening hours by authored daily schedules.
- Apply authored dawn/dusk cultivation and Qi-gain modifiers.
- Vary encounter eligibility and weights by time of day.
- Keep schedules and bonuses data-driven rather than adding one-off hour checks to UI components.

Acceptance: the same action can produce a different valid availability or modifier at different hours; schedule boundaries and midnight transitions are covered by tests.

### F2 — Variable-ratio rewards
Priority: high engagement payoff after the clock and gathering paths are stable.

Add seeded weighted drop tables to gathering, combat and eligible quest rewards:
- Common materials such as ordinary herbs have high weights.
- Rare items such as pills have lower weights and remain occasional outcomes.
- Keep reward eligibility, quantity and weight definitions in authored data.
- Use the persisted deterministic world/game seed so a saved action sequence replays consistently. Record awarded drops in the event/Chronicle history.

Acceptance: distribution tests verify relative weights over a large deterministic sample; gameplay tests verify inventory limits, reward source eligibility and replay consistency. No pity timer is required for the initial implementation.

### F3 — Normal-distribution skill checks
Priority: medium; treat as a combat-feel experiment before replacing the current D20 model.

Prototype a bell-curve check using three smaller dice (3d6) in place of a flat 1d20 for the selected check types:
- Keep modifiers, difficulty classes, advantage/disadvantage and displayed roll details explicit.
- Compare success-rate curves against the current D20 system before adopting the change.
- Decide separately whether the change applies to skill checks only or also to attacks, saves and other D&D-derived rolls.
- Do not silently mix 3d6 and D20 rules within the same check category.

Acceptance: probability tables and balance tests cover representative modifiers/DCs, natural extremes, advantage/disadvantage and migration of any persisted roll assumptions. Adoption requires a documented rules decision.

### F4 — Homeostasis and diminishing recovery
Priority: medium.

Make recovery taper as HP, Stamina and Qi approach their respective maximums:
- Recovery is strongest when the resource is low and diminishes as it approaches its cap.
- Use a bounded diminishing-returns curve, for example scaling recovery by the proportion of the resource still missing.
- Tune HP, Stamina and Qi independently; do not assume one recovery rate fits all three.
- Preserve explicit healing items, techniques and other authored recovery effects as separate sources.

Acceptance: tests prove recovery is greater when more depleted, approaches zero near the cap, never exceeds the maximum, and cannot create a free full-heal loop.

### F5 — Token-bucket action limits
Priority: low; revisit only if stock depletion and action costs do not adequately prevent spam.

Use a token bucket for repeated gathering and study actions:
- Refill one token per in-game hour.
- Consume one token per eligible action.
- Reject or defer the action when the bucket is empty, with a clear explanation.
- Persist bucket capacity, current tokens and refill remainder/time.
- Integrate with existing gathering-stock depletion, stamina costs and study progression rather than duplicating their restrictions.

Acceptance: refill timing, partial refills, save/resume behavior, action consumption and empty-bucket handling are deterministic and tested.

### F6 — Half-life decay
Priority: last; tune only after core recovery and progression balance are established.

Use exponential decay for effects that should fade gradually over in-game time:
- Poison and temporary buffs may decay by authored half-life values instead of only flat-duration expiration.
- NPC affinity or other relationship measures may drift toward a defined baseline over days when there is no reinforcing interaction.
- Store the relevant last-updated time and half-life so offline catch-up applies the same result as continuous play.
- Use per-effect/per-relationship tuning and sensible clamps; permanent memories, major relationship events and irreversible world facts must not decay.

Acceptance: continuous and offline updates yield equivalent results; tests cover half-life intervals, long elapsed periods, lower bounds and protected permanent state.

### Cross-cutting implementation rules
- These systems remain rule-driven; AI must not decide rolls, rewards, recovery, decay or world mutations.
- Randomized results use persisted seeds and stable action/event IDs, preserving deterministic replay.
- Add each system as an isolated feature slice with unit, migration and browser coverage where relevant.
- Do not bundle all six into one release. Prioritize F1 first, then F2, evaluate F3, and proceed through the remaining items after balance evidence supports them.

## v0.1.15–v0.1.19 delivery track

This consolidated release completes the five agreed gameplay slices without publishing intermediate versions. The release process remains a single v0.1.19 bump after the full quality gate.

### v0.1.15 — Faction and territorial governance
- [x] Surface the selected player's faction rank and reputation in Character.
- [x] Expose controller, pressure, stability and contested state for each territory.
- [x] Reward positive dialogue standing only when the NPC faction ID exactly matches the player's selected affiliation; do not infer equivalence between legacy local factions, sects and broader alliances.

- [x] Add once-per-day local relief, patrol, mediation and sect petition actions with costs, D20 checks, territorial pressure and faction-standing consequences.
### v0.1.16 — Player-facing NPC conversations
- [x] Replace the three topic buttons with a conversation panel and explicit response choices.
- [x] Support authored work, rumour, faction, history and trust-gated personal topics.
- [x] Resolve Persuasion, Insight and Intimidation through deterministic D20 checks and persist the resulting trust/memory/Chronicle changes.
- [x] Preserve concealed NPC identities and their separate discovery checks.

### v0.1.17 — Deterministic living-world requests
- [x] Generate optional relationship requests from present NPC trust state.
- [x] Generate optional territorial stability requests when pressure is elevated.
- [x] Persist acceptance and completion state in the existing Save.progress map; validate completion against current saved NPC/territory state before paying rewards.
- [ ] Integrate the broader three-valued quest-condition and authored branch engine into every campaign and secret quest chain (remains a larger M7 task).

### v0.1.18 — Character progression integration
- [x] Evaluate existing class/profession unlock requirements against saved flags, quests, NPC trust, skills, cultivation, faction reputation and herb knowledge.
- [x] Expose eligible paths and next-realm breakthrough guidance in Character.
- [x] Persist class adoption and profession acquisition without adding a save migration.
- [ ] Complete mastery XP/rank progression, sect governance and all advancement reward paths (remains open in M5/M8).

### v0.1.19 — Tactical combat extension
- [x] Add a once-per-round bonus-action Feint resolved with a D20 Deception check against the selected enemy's defence.
- [x] A successful Feint grants advantage on the next weapon or technique attack in that round; a failed Feint still spends the bonus action.
- [x] Add deterministic regression coverage for successful/failed checks, action limits and advantage application.
- [ ] Complete the broader D&D action economy, player reactions, injuries and recovery (remains open in M8).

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
- [x] Connect the authored Iron-Tusk threat to location pressure, NPC mortality and campaign branch changes (v0.2.0); broader ecology, market scarcity and territory-event UI integration remain open.
- [ ] Add deterministic event replay, audit history and save recovery coverage.

### M3 — Shared-world multiplayer
Status: shared campaign and account foundations exist; production acceptance remains open.
- [x] Google OAuth, cloud character save API, shared campaigns, party membership, presence and server-validated actions.
- [ ] Test reconnect, concurrent writes, ownership boundaries and solo/offline fallback under realistic conditions.
- [ ] Define shared-world clock ownership and event ordering across campaigns.
- [ ] Add moderation, abuse prevention and player reporting before public beta.

### M4 — Presentation and player identity
Status: v0.2.0 shell redesign in progress; actual bespoke raster artwork remains a separate gradual track.
- [x] Responsive MUI v9 shell, map, Chronicle, quest journal and Character Studio.
- [x] Persistent desktop navigation, mobile bottom tabs, contextual NPC/location/supply rail and collapsible mobile details (v0.2.0 branch).
- [x] Character image framing and layered WebP renderer infrastructure.
- [ ] Populate and QA real modular WebP character assets over time.
- [ ] Populate location/background art over time without blocking gameplay work.
- [ ] Keep character art modular by body, face, hair, outfit, accessory and expression.

### M5 — Character identity and progression foundation
Priority: current workstream.
- [x] Persist selected primary martial class and secondary professions plus basic profession progress values (PR #60). Add configurable class/profession mastery calculation (PR #93); per-path mastery save persistence and UI integration remain open.
- [x] Separate class rarity from cultivation realm, class mastery and profession mastery (PR #84 and #93).
- [x] Support rarity-based class/profession capacity in the global world reducer: Common unlimited, Legendary unique, other limited tiers require authored caps (PR #84). Permanent death releases held path capacity globally (PR #101). Ownership/succession UI remains deferred.
- [x] Connect authored class/profession unlock conditions to quest, NPC trust, skills, cultivation, faction and discovery facts through the saved progression profile and Character UI.
- [ ] Complete character creation, progression UI, migration and deterministic test coverage.
- [ ] Implement sect membership/ranks and faction rank ladders as independent affiliations.

### M6 — Character lifecycle, calendar and mortality
Priority: after progression profile persistence is stable.
- [x] Define deterministic calendar conversion at 3x real elapsed time, age calculation and life stages (PR #86).
- [x] Convert real elapsed milliseconds to game minutes at 3x using integer arithmetic and fractional carry (PR #86); persist and process offline time on resume, including ten-minute AFK combat damage (v0.2.0).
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
- [x] Combat depth foundation: D20 attacks, enemy intent, initiative, tactical movement, melee reach, opportunity reactions, two-to-four-opponent encounters, target selection and bonus-action Feint (v0.1.8–v0.1.19). The full action economy, player reactions, technique interactions, injuries, recovery and balance remain open.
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

## Repository truth and execution policy (reviewed 2026-12-23)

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

1. **P0 — Repository truth and safety [complete]:** this roadmap is canonical; secondary roadmap pointers resolve here; CI is mandatory; local saves and migrations are preserved; pnpm 10 lockfile and frozen CI installs are verified (Issue #107); corrupt-newest-snapshot fallback is complete (Issue #108).
2. **P1 — Save and lifecycle integration:** Issue #63 (persisted 3× world clock/offline policy) and Issue #64 (birth tick, age, life-stage display and once-only Chronicle transitions) are complete. Continue with sickness, combat death, permanent retirement and succession persistence under Issues #65–#67.
3. **P2 — One complete campaign:** validate actual authored quest graphs, NPC availability/death fallbacks, rewards and hidden-chain prerequisites; prove no blocking softlocks.
4. **P3 — World-event write-through:** prove one real player action updates its domain state, persists a sequenced event, rebuilds the same projection after restart, and is visible in the correct scope. Expand only after this acceptance path works.
5. **P4 — Local release acceptance:** Windows playtest, updater/local-change recovery, mobile/desktop, hydration, accessibility, performance and balance.


### World-clock operating policy — 2026-12-23

- There is no manual pause state in the local game. The world continues to advance at 3 game minutes per real minute while the player is away, including when the application is closed.
- On restore, all elapsed wall time is caught up. Work is split into reducer batches of at most 30 real days; batches repeat until the persisted world timestamp reaches the current timestamp. Elapsed time is not silently discarded.
- A repeated timestamp is a no-op. A wall-clock rollback never moves the persisted world timestamp backwards or subtracts game time; catch-up resumes only after wall time exceeds the last persisted timestamp.
- Combat inactivity remains a separate ten-real-minute damage deadline and is reset by valid player actions.
- New characters begin at age 18. Existing saves migrated from v1–v17 receive an 18-year-old baseline anchored to their canonical saved world minute; that birth tick is then persisted in v18.
- Age is derived from the persisted birth tick and world minute. Life-stage thresholds are 16, 30, 50, 70 and 85 years; each crossed boundary adds one stable Chronicle entry.
- Sickness, natural mortality, combat death and succession remain separate lifecycle integration work tracked by Issues #65–#67.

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


### Source-usage audit — 2026-12-23

A focused reachability audit covered the TypeScript/TSX tree, the app entry point, route imports, subsystem call sites and the standard unit-test script.

- Removed the unreferenced `QuestJournal` duplicate (the live navigation uses `QuestBoard`), the unreferenced development-only `GitHubUpdateNotifier`, and the unused `paintPixelCharacterPortrait` wrapper.
- Retained test-first domain foundations when they map to approved integration work: quest conditions/graph validation (#69), lifecycle and succession (#63–#67), mastery/qualification (#68, #114), ecology and village economy (#114), and persisted world projections (P3).
- Confirmed NPC learning and genealogy are live engine dependencies, NPC dialogue validation is used by the dialogue API, and updater stash/release helpers are used by the local updater. These are not dead modules.
- `pnpm-lock.yaml` is committed, `packageManager` is `pnpm@10.0.0`, and every CI install uses `--frozen-lockfile`; Issue #107 is complete.
- The exact mainline tree at `a6dc16b` passed static/unit checks, four E2E shards and production build (CI #1394). The cleanup and clock consolidation in this branch are separately gated by full PR CI.

This audit deliberately distinguishes unreachable code from incomplete features. Test-backed modules mapped to an approved integration issue remain staged foundations until they are wired to the playable save/UI flow; they are not described as finished gameplay.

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

The approved priority is now a **text-first RPG with a deterministic D&D 5.5e-compatible D20 rules foundation**, using the official SRD 5.2.1 as the shared-mechanics reference. Do not make bespoke artwork, Canvas/WebGL, or AI-generated runtime content prerequisites for this release sequence. The player should be able to understand the world, make meaningful choices, resolve uncertainty with transparent dice rules, fight, progress and complete the first-region campaign entirely through text and ordinary MUI controls.

This sequence supersedes the earlier v0.1.6–v0.1.10 ordering below. It does not change the long-term M0–M10 domain roadmap or authorize an AI Game Master.

### v0.1.5 — Core correctness and persistence

- Complete the uninterrupted character progression loop, durable saves, snapshot recovery, world-event replay and baseline D20 corrections.
- Establish the MUI v9 application shell and accessible, asset-independent UI.
- Keep the current save format compatible.

Acceptance: implemented and released as v0.1.5 on 2026-12-21.

### v0.1.6 — Text-first RPG and D20 rules foundation

- Treat text narration, authored scenes, contextual NPC dialogue, player choices, checks, combat results and the Chronicle as the primary gameplay surface.
- Complete the reusable deterministic rules layer for ability checks, skill checks, saving throws, attack rolls, proficiency, expertise, advantage/disadvantage, AC, initiative, action resources, damage dice, critical damage and death saving throws.
- Register every tabletop rules test in the standard CI unit-test command; no rules suite may exist outside the required quality gate.
- Add rule provenance and explicit adapters from Atom's existing wuxia attributes and mastery to the six D20 abilities and skills.
- Clearly separate SRD-derived common mechanics from original Jianghu rules such as Qi, cultivation, meridians, martial techniques, sect hierarchy and mortality adaptations.
- Ensure dice seeds and full roll results are reproducible and persistable; rejected actions do not mutate the save or seed.
- Keep artwork optional and do not add a rendering engine or asset-generation dependency.

Acceptance: the rules library is covered by deterministic CI tests; critical dice double while flat modifiers are added once; AC and initiative helpers follow the documented SRD model; death saves cover natural 1/20, three successes/failures and damage at 0 HP; the player can perform text-based exploration, NPC interaction and checks without art assets.

### v0.1.7 — Complete authored Region 1 campaign

- Deliver one complete, authored campaign from character entry through a defined ending.
- Integrate quest conditions, three-valued branch resolution, prerequisites, rewards, secrets and discoveries into every relevant story path.
- Make quest and story progression recoverable if an NPC dies, moves, becomes unavailable, changes allegiance or leaves the region.
- Resolve known blocking softlocks and add explicit terminal or fallback paths.
- Improve the text reading flow, dialogue choices, consequence summaries, quest journal and Chronicle.
- Keep narrative authored and deterministic; no AI GM, no runtime LLM dialogue and no action-per-day limit.

Acceptance: a fresh player can create a character, discover and complete the first-region campaign, make materially different choices, receive valid rewards, close/reopen the application and continue with the same consequences without developer intervention.

Implementation update (2026-12-21): Missing Herbalist was merged and published in v0.1.7. CI covers deterministic success/failure paths, retry/recovery routes, resource consumption and contextual village dialogue. A fresh-player Windows playthrough through the campaign ending is still required for acceptance.

### v0.1.8 — Integrated D&D combat and martial progression

- Replace the current flat-damage combat exchange with a fully integrated, deterministic turn-based resolution path using the v0.1.6 rules layer.
- Resolve initiative, attack vs AC, weapon damage dice, critical hits, saving throws, conditions, movement and action/bonus-action/reaction budgets.
- Give enemies readable intent and validated attack profiles; make player and enemy turns explicit and persist turn state, dice seeds and combat history.
- Integrate equipment and armor calculations, injuries, recovery, stabilization and death-save transitions with combat.
- Connect martial techniques, weapon proficiencies, skills, cultivation breakthroughs, manuals and training to the same progression and resolution contracts.
- Identify each Jianghu-specific mechanic as an original adaptation where it intentionally differs from SRD rules.

Acceptance: encounters are deterministic and replayable; every action has validated costs and legal targets; critical damage, AC, saving throws, conditions and death outcomes match the documented rule contracts; combat can be saved, reloaded and resumed without lost or duplicated turns.

Implementation update (2026-12-21): v0.1.8 now integrates deterministic initiative rolls, D20 attack vs AC, weapon damage dice, critical hits, proficiency/expertise, enemy condition saving throws, persisted death saves, stabilization and permanent-death memorial flow. The release is an integrated combat foundation, not full combat acceptance. Remaining v0.1.8 gaps: enforce initiative turn order, add tactical movement and action/bonus-action/reaction budgets, add multi-enemy sequencing, and prove combat save/reload/resume.

### v0.1.9 — Persistent character, NPC and world consequences

- Connect player actions, combat outcomes, quests, NPC state, faction standing, resources, territory and local economy to ordered, idempotent world events.
- Complete character life-cycle integration: age, sickness, injury, death saves, stabilization, permanent death, Chronicle/memorial and successor quest availability.
- Integrate NPC schedules, relationships, knowledge, life events and deterministic fallback behavior with the authored campaign.
- Prove world-event write-through, replay and save recovery for a complete player journey.
- Validate local SQLite save migration, backup/export/import and corruption recovery with the new gameplay state.
- Keep shared campaign actions server-authoritative; verify membership, ownership, event ordering and solo/offline fallback before treating multiplayer as accepted.

Acceptance: all meaningful gameplay mutations persist with a source, actor, scope, tick and stable identity; replay after restart reproduces the same world; character and NPC lifecycle outcomes do not strand quests or duplicate events; solo local play remains functional without cloud services.

### v0.1.10 — First-region text RPG release candidate

- Deliver one coherent first-region text RPG loop: character creation, exploration, NPC interaction, ability/skill checks, branching quests, D20 combat, rewards, cultivation and long-term consequences.
- Make the core playable without any optional artwork, image-generation service or WebGL renderer.
- Complete MUI v9 UX across World, Map, Stories, Quests, Chronicle, Character, Codex, combat and party screens; retain the simplified standard-component direction and existing AppBar.
- Verify responsive behavior at 320, 390, 768, 1024 and 1440 CSS pixels, keyboard-only operation, focus visibility, accessible names, reduced motion, semantic landmarks and WCAG 2.2 AA contrast.
- Audit hydration, runtime errors, route behavior, local updater safety, security boundaries, performance, all save migrations and event replay.
- Complete fresh-character and legacy-save journeys through combat and campaign completion; record Windows playtest findings.
- Bump package version, player changelog and release metadata to v0.1.10 only after all release gates pass. Do not publish a release candidate solely because the version string changed.

Acceptance: all required CI jobs are green; the full first-region solo campaign passes end-to-end and restart acceptance; no known critical gameplay, persistence, security, accessibility or responsive blocker remains; remaining work is explicitly documented without overstating multiplayer or world-simulation completeness.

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
