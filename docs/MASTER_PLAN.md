# Atom — Master Game Plan

**Document status:** Approved planning baseline  
**Baseline date:** 2026-12-27  
**Last roadmap update:** 2027-01-01  
**Repository:** snowep/Atom  
**Default branch:** main  
**Planning branch:** docs/depth-of-play-roadmap  
**Application release status:** v0.5.3.1 development build is published on `installer-downloads`; no stable release tag exists. The first stable release remains v1.0.0.0 after M6 acceptance.

## 1. Product definition

Atom is a local-first, browser-based, persistent Wuxia/Murim role-playing game with the systemic ambition of a living-world MMORPG.

Its design references are:

- **Satisfy from Overgeared:** high-level inspiration for a world that operates independently, meaningful professions, player-driven progression, crafting, economy, discovery, social systems, and consequential NPCs.
- **Dungeons & Dragons:** the official SRD rules as the mechanical foundation for action resolution, checks, combat, damage, healing, conditions, rests, and dice.
- **Old Greg's Tavern:** inspiration for browser-based, text-forward gameplay and interaction.

These are references, not source material to copy. Atom's setting, story, dialogue, characters, factions, locations, items, martial arts, art, and original game content must be its own. Do not copy protected Overgeared characters, plotlines, names, items, or proprietary game content. Preserve established Atom Wuxia/Murim story material and game decisions when that material is brought into the new foundation.

The game is initially single-player and local. Multiplayer is a future direction; the architecture should avoid unnecessary coupling that would make a later authoritative shared-world server impractical.

### Product principles

1. The world exists independently of the player.
2. NPCs have identities, needs, goals, memories, schedules, relationships, and limited knowledge.
3. Game state and outcomes are authoritative in the game engine, never in generated prose.
4. The player can pursue different lives: martial artist, merchant, blacksmith, alchemist, explorer, assassin, sect disciple, wanderer, collector, and other supported paths.
5. Professions, exploration, social standing, equipment, economy, cultivation, and combat interconnect.
6. A small functioning world is more valuable than a large collection of empty locations.
7. The game must remain fully playable without an AI model or internet connection after installation.

## 2. Fixed technical constraints

| Area | Decision |
|---|---|
| Frontend | React |
| Web framework | Next.js App Router |
| Language | TypeScript |
| UI component system | MUI v9 |
| Local application server | Node.js |
| Database | SQLite |
| ORM and migrations | Drizzle ORM / Drizzle Kit |
| Initial SQLite driver | better-sqlite3, subject to native-runtime compatibility tests |
| Validation | Zod |
| UI state | Zustand where client-side shared state is needed |
| Unit and integration tests | Vitest |
| Browser acceptance tests | Playwright |
| Windows installer | NSIS-based installer, subject to component/plugin license audit |
| Build and CI | GitHub Actions |
| AI | Optional first-party Atom-built algorithms/models only |
| Desktop framework | None |
| Initial play mode | Local single-player |
| Update behavior | Notification plus user-initiated Download & Update; interactive installer |

### Non-negotiable constraints

- No Electron.
- No Tauri or other embedded-browser desktop wrapper.
- The game UI runs in the player's normal browser.
- MUI v9 is the UI component standard; do not downgrade it.
- No mandatory cloud service for gameplay.
- No external AI API, external model, pretrained LLM, llama.cpp, or hosted inference.
- Do not let an AI system decide or fabricate authoritative game outcomes.
- The application must not silently download, install, replace, pull, or restart for updates.
- Save data must be separate from application files.
- All gameplay and world simulation must continue when GitHub is unreachable.

## 3. Runtime, installer, and local storage

### 3.1 Operating model

The Windows installer places the Atom application and a validated, bundled Node.js runtime on the player's PC. The launcher starts the local Next.js application server, bound to loopback only (127.0.0.1), and opens the default browser at the local application address.

The browser is the entire game client. The Node.js process provides the local application server and authoritative game engine. No embedded browser is packaged.

The exact port-selection, process ownership, shutdown, and relaunch behavior must be tested. The server must not listen on all network interfaces by default.

### 3.2 Installer

The installer is part of M0, not a post-release addition.

Expected installation experience:

1. Check Windows compatibility and installation permissions.
2. Install Atom application files.
3. Install the bundled Node.js runtime selected and verified by CI.
4. Create the local data/configuration directories.
5. Initialize the database and apply migrations.
6. Register the Atom launcher.
7. Create Start Menu and desktop shortcuts.
8. Launch Atom in the player's default browser.

The initial target is Windows. Do not imply macOS or Linux installer support until separately planned and tested.

NSIS is the current installer-tool selection. Audit the license of NSIS itself and each selected compression module, plugin, and redistributable component before packaging. Do not assume every optional NSIS component has identical licensing terms.

### 3.3 Data separation

Keep application files and player data separate. Proposed user-level layout:

- Application and bundled runtime: **%LOCALAPPDATA%\Programs\Atom**
- Persistent data: **%LOCALAPPDATA%\Atom\data**
- Backups: **%LOCALAPPDATA%\Atom\backups**
- Configuration: **%LOCALAPPDATA%\Atom\config**
- Logs: **%LOCALAPPDATA%\Atom\logs**
- Optional local model/training artifacts, only if later required: **%LOCALAPPDATA%\Atom\models**

The primary database is a local SQLite file, initially **atom.db**.

Uninstalling the application must preserve game data by default. Removing saved worlds must require a separate, explicit user choice. Database migrations must be versioned, tested, and recoverable from backups.

### 3.4 Runtime pinning

Use a supported Node.js LTS line and pin the exact runtime used to build and test each installer. As of the baseline date, the official Node.js release page lists Node.js 26 as LTS. Before selecting it for the installer, prove compatibility across Next.js, MUI, better-sqlite3 native binaries, Drizzle, and the packaging pipeline. If any required dependency is not compatible, select another supported LTS line and record the decision. Do not use an unverified runtime just because it is the newest.

## 4. Manual update policy

Atom provides update notifications and a user-initiated **Download & Update** action. It is not a silent or background updater.

### Required behavior

- On application startup, check the public release manifest and relevant main-branch CI metadata when internet access is available.
- Provide manual **Check for Updates** and **Download & Update** actions.
- Offer an installable update only when the public manifest, exact source commit and successful main-branch CI run agree.
- Show the installed version, available version, concise changes, and relevant changelog/compare/build links.
- On an explicit Download & Update action, download the public versioned Windows installer, validate its declared size, executable header and SHA-256 digest, inspect Authenticode status, save it into the user's Downloads folder, and start the normal visible installer.
- If there is no internet connection, GitHub is rate-limited, or the check fails, keep gameplay available and report the update check as unavailable.
- Code signing is optional for distribution. A signed installer must pass signature and pinned-publisher checks; an unsigned installer is accepted only when Windows reports `NotSigned`. Invalid signatures are rejected.

### Explicitly prohibited behavior

The application must not automatically:

- run git pull or alter the local Git working tree;
- download an update package without the player's explicit action;
- silently install or replace application files;
- migrate the database as part of a background update;
- restart the application without the player completing the interactive installer;
- roll back or switch application versions.

The player must explicitly choose **Download & Update** and complete the standard interactive installer. The installer may replace application/runtime/launcher files while preserving the separate player-data directory. This remains a player-initiated install workflow, not an automatic updater.

The build must embed the installed version and source commit SHA. The updater must distinguish a newer source commit from a validated, publicly available installer. The current development build is v0.5.3.1; its unsigned installer and manifest have been published and anonymously verified.

## 5. Rules foundation: D&D SRD 5.2.1

Use the official **System Reference Document v5.2.1** as the licensed rules reference and mechanical foundation. The SRD is published under Creative Commons Attribution 4.0 International (CC-BY-4.0). Use only content actually included in the selected SRD and comply with its attribution and license requirements. Do not assume the SRD grants rights to reproduce the full D&D books, settings, trademarks, characters, or excluded content.

The implementation should translate the mechanical concepts into Atom's Wuxia/Murim presentation while preserving the behavior of the selected SRD rule where it is used.

Potential terminology adaptations:

| Rules concept | Atom presentation |
|---|---|
| Ability scores | Character attributes |
| Strength | Physical Power |
| Dexterity | Agility |
| Constitution | Vitality |
| Intelligence | Comprehension |
| Wisdom | Perception |
| Charisma | Presence |
| Class/path | Martial Path or character discipline |
| Spell/ability | Technique or ability, where mechanically appropriate |
| Spell resource | Qi reserve, only where the adapted mechanic supports it |
| Proficiency | Training or mastery |
| Feat | Martial talent or specialized talent |
| Hit Points | Vitality / health |
| Armor Class | Defense |
| Initiative | Combat order |

This mapping is a presentation proposal, not permission to change the underlying math arbitrarily. Each adapted rule needs a traceable rules specification and tests.

### 5.1 Do not make everything a d20 roll

The game must use the complete standard D&D polyhedral dice set:

- **d4**
- **d6**
- **d8**
- **d10**
- **d12**
- **d20**
- **Percentile d100**, rolled using two d10s (tens die and units die)

A **d3** is not an additional standard physical die; when a rule specifically calls for a d3, implement the standard d6-based procedure (roll a d6 and divide by 2, rounding up) or another explicitly documented equivalent. Do not invent a random roll when the rule specifies a fixed value.

Examples of appropriate use:

| Situation | Resolution |
|---|---|
| Ability checks, saving throws, and attack rolls | d20 plus applicable modifiers |
| Advantage/disadvantage | Two d20s; keep the higher/lower result as the rule requires |
| Weapon and feature damage | The exact damage dice specified by the relevant rule, which may be d4, d6, d8, d10, or d12 |
| Healing | The exact dice or fixed values specified by the relevant rule |
| Hit Dice and recovery | The character/rule-defined die |
| Percentile tables and d100 outcomes | Two d10 percentile dice |
| Other random tables and encounter procedures | The die or expression specified by that table/rule |
| Fixed rule outcomes | Fixed value; do not substitute a die roll |

The engine must not force damage, healing, recovery, loot, encounters, or every action through a d20 check. The governing rule determines the die and procedure.

### 5.2 Central DiceEngine

Build one reusable, tested DiceEngine used by combat, character progression, healing, encounters, tables, and other game systems.

Initial expression examples:

- 1d4
- 2d6+3
- 3d8+5
- 1d10
- 1d12
- 1d20
- 1d100
- 1d3 where a rule specifically requires it

Required capabilities:

1. Roll all supported die types.
2. Roll multiple dice and combine them.
3. Apply positive and negative modifiers.
4. Parse a safe, restricted dice-expression grammar; never evaluate user input as executable code.
5. Support percentile dice as two d10s with explicit tens/units handling; document the 00 result convention (00 represents 100).
6. Support advantage/disadvantage as a specific d20 mechanic, not as a generic replacement for all dice.
7. Preserve every individual die result, modifier, subtotal, and final total.
8. Support rule-defined rerolls, additional dice, critical-hit procedures, and keep/drop operations when required by the selected rule.
9. Provide a deterministic seeded random source for tests and reproducible world simulation.
10. Provide an injectable production random source and record authoritative outcomes for save/audit/replay purposes.
11. Version the resolution implementation so historical saved results remain understandable after rules changes.
12. Enforce bounds on expression length and dice count to prevent abusive or accidental resource use.

Use a random-source interface. Tests must use a seeded source so failures are reproducible. World simulation should use persisted seeds/event-specific random streams or record all draws so simulation behavior can be reconstructed. Production player rolls must use a proper unbiased source; do not use Math.random for authoritative rolls.

Example roll record fields:

- roll ID;
- game/world event ID;
- rule/action that requested the roll;
- expression and die procedure;
- individual die faces;
- modifiers;
- kept/discarded results, if applicable;
- total;
- RNG/resolution version;
- timestamp or world tick.

The dice service is a core part of M1 and must be used by every relevant domain rather than reimplemented in individual features.

## 6. Game systems

### 6.1 Character and progression

Characters have six adapted ability scores, derived modifiers, skills, training/proficiency, health, resources, equipment, conditions, martial techniques, professions, talents, reputation, and progression.

Keep cultivation and martial mastery distinct from ordinary character advancement where the design calls for it. Profession mastery must be able to progress independently of fighting ability. A master artisan need not be a powerful fighter, and a powerful martial artist need not be a master merchant or blacksmith.

### 6.2 Martial arts and cultivation

Implement original Wuxia/Murim techniques, styles, internal energy/Qi, training, comprehension, and cultivation stages. These systems must have explicit rules, costs, prerequisites, limits, and testable effects. Do not make cultivation a cosmetic label for character level.

### 6.3 Combat

Combat is turn-based for the first playable release and uses the SRD-derived resolution model. It needs initiative/order, action economy, attacks, defenses, reactions, damage, healing, conditions, resources, equipment effects, enemy tactics, retreat, and encounter termination.

Every combat result is calculated by the rules engine. Narrative text reports what happened; it cannot change the result.

### 6.4 Professions, crafting, and economy

Support connected systems for gathering, harvesting, material quality, recipes, tools, crafting skill, production conditions, durability, trade, shops, supply, demand, market inventory, and pricing.

An item's quality and properties should have an explainable relationship to its materials, recipe, crafter skill, technique, tools, and production conditions. Random variation is controlled by explicit rules and dice, not arbitrary prose.

### 6.5 Quests, factions, and reputation

Quests have structured objectives, triggers, state transitions, rewards, prerequisites, and persistent consequences. Factions/sects have membership, hierarchy, resources, goals, relationships, and reputation. NPC/player relationships must influence interactions through explicit rules.

### 6.6 Exploration and world events

Support locations, travel, discoveries, hidden areas, environmental conditions, resources, encounters, events, and consequences. A player should be able to explore without the world being reduced to a linear dialogue tree.

## 7. Living-world and NPC simulation

The world must continue to simulate when the player is not directly interacting with it, subject to defined offline simulation rules.

### 7.1 NPC data

Each NPC needs a stable identity and structured state, including:

- name and identity;
- attributes and capabilities;
- personality parameters;
- profession and affiliations;
- current location and activity;
- schedules and needs;
- short- and long-term goals;
- relationships;
- episodic memories;
- semantic/world knowledge;
- resources and inventory;
- injuries, conditions, and other relevant state.

NPC knowledge is limited. An NPC must not automatically know all player actions or all world events. Information spreads through explicit observation, communication, reputation, reports, and other modeled channels.

### 7.2 Deterministic baseline intelligence

M2 must work without machine learning or an LLM. Begin with:

- finite-state machines where appropriate;
- behavior trees;
- utility-based action selection;
- goal-oriented action planning (GOAP) where useful;
- schedule and need evaluation;
- relationship and reputation calculations;
- memory retrieval and knowledge boundaries.

NPC actions must be legal under the same world and rules constraints as player actions.

### 7.3 World simulation

The simulation needs a world clock, scheduled activities, travel, resource production/consumption, market changes, faction activity, encounters, event generation, and persistence. Simulation may use deterministic event/tick scheduling and bounded processing so offline progression does not create unbounded work.

When the player returns, the world should reflect the simulated passage of time, within rules governing offline progression.

## 8. AI policy: Atom-built only

No external AI models or external model runtimes are part of Atom.

Explicitly excluded:

- llama.cpp;
- OpenAI, Claude, Gemini, or other hosted model APIs;
- downloaded pretrained LLMs;
- third-party inference services;
- mandatory internet-based AI.

If AI beyond deterministic algorithms is justified, develop it as Atom-owned technology:

1. Establish a measurable behavior problem that deterministic algorithms do not solve adequately.
2. Build and evaluate a baseline first.
3. Generate game-specific training/evaluation scenarios from Atom's own simulation.
4. Implement the model, initialization, training loop, inference, versioning, and evaluation without pretrained weights.
5. Evaluate on held-out world seeds, unseen NPC personalities, unfamiliar situations, and regression scenarios.
6. Measure runtime, memory, model size, and behavior quality.
7. Keep the model optional and replaceable.
8. Never give it authority over dice, combat results, inventory, quests, economy transactions, or other game state.

A neural network is optional, not a required milestone outcome. The requirement is to develop appropriate intelligence in-house if it is needed; do not build a large language model just to claim the game has AI. Natural-language dialogue can begin with structured intent parsing, templates, and contextual response composition, then be improved only if tests demonstrate a need.

## 9. User experience and art direction

The primary interface is text-forward and designed for meaningful reading and interaction, not an encyclopedia or generic dashboard. Use MUI v9 components consistently.

The game should expose character status, location, time, nearby actors, available interactions, inventory, quests, combat state, and world events with clear navigation.

Art direction:

- Wuxia/Murim manhwa-inspired character presentation.
- Chinese ink-painting atmosphere for scenery and environments.
- Original, modular character and environment assets.
- Avoid generic placeholder art as a substitute for a deliberate visual system.
- Keep visual assets separate from game rules and simulation.

## 10. Architecture and domain boundaries

Keep game logic independent of the Next.js UI and persistence implementation. Prefer pure domain functions and explicit commands/events.

Proposed domain packages:

- game-core;
- rules-engine;
- dice-engine;
- character-engine;
- cultivation-engine;
- world-engine;
- npc-engine;
- combat-engine;
- quest-engine;
- profession-engine;
- item-engine;
- economy-engine;
- faction-engine;
- dialogue-engine;
- event-engine;
- save-engine;
- optional atom-ai package.

These are logical boundaries; do not split every module into a separate package without a concrete need. Use a monorepo layout only if it improves dependency boundaries and testing.

SQLite/Drizzle provides local persistence. Use database transactions for state changes that must be atomic. Store schema migrations under version control. Avoid storing the authoritative database inside the Git checkout or application installation directory.

Multiplayer is not implemented in the initial milestones. Preserve useful boundaries: stable IDs, command-based mutations, authoritative server-side rules, world/player separation, event history, and versioned persistence. Do not prematurely build networking, account infrastructure, or hosted services.

## 11. Roadmap and acceptance criteria

The approved core roadmap remains M0 through M6, with the separate **Depth of Play** milestone inserted after M4 acceptance and before M5. Milestones are not complete merely because a screen or placeholder exists. Each must satisfy its acceptance criteria and tests. The order is M0 → M1 → M2 → M3 → M4 → Depth of Play → M5 → M6.

### M0 — Foundation

Scope:
- Initialize repository structure and development conventions.
- Configure React, Next.js App Router, TypeScript, and MUI v9.
- Establish Node.js runtime and local application launcher.
- Configure SQLite, Drizzle, migrations, and data directories.
- Build the first Windows installer.
- Separate application files from save/configuration data.
- Add build metadata containing version and source commit.
- Implement GitHub main-branch update notification only.
- Configure GitHub Actions, linting, type checking, tests, and production build.
- Establish logs, backups, error handling, and security defaults.

Acceptance:
- A clean Windows environment can install Atom.
- Atom launches its local Node.js server and opens the default browser.
- Server binds to loopback by default.
- Database initializes and persists across restarts.
- Uninstall preserves player data by default.
- Update check can report a newer main build and fails gracefully offline.
- No automatic download, pull, install, replace, restart, or rollback occurs.
- CI can build and test the application.

### M1 — Character and Rules Engine

Scope:
- SRD-derived rule specifications.
- All six standard polyhedral dice and percentile d100 service.
- d3 handling when rules require it.
- Safe dice-expression parser and roll audit records.
- Attributes and derived modifiers.
- Checks, saves, attacks, damage, healing, conditions, rest/recovery, and action economy.
- Character creation, equipment, skills, training, martial paths, and progression.
- Persistent character records.

Acceptance:
- Rule examples have unit tests tied to the selected SRD section.
- d4/d6/d8/d10/d12/d20 and percentile d100 are tested.
- Advantage/disadvantage uses the correct two-d20 procedure.
- d3 is simulated only when a relevant rule calls for it.
- Dice expressions preserve their component results and modifiers.
- Character creation and save/load work across app restarts.
- Rule calculations do not depend on the UI.

### M2 — Living World

Scope:
- World clock and simulation ticks.
- Locations, settlements, travel, and environmental state.
- NPC identities, personalities, goals, schedules, memory, and relationships.
- Sects/factions and social structure.
- Resource availability, market state, and world events.
- NPC knowledge boundaries and information propagation.

Acceptance:
- NPCs act without player prompts.
- NPC schedules and goals create observable world changes.
- NPC memory and relationships persist.
- NPCs do not know information they could not have acquired.
- World state advances and persists across sessions.
- Simulation is bounded, testable, and reproducible from recorded state/seeds.

### M3 — Gameplay / First Playable

Scope:
- Text-based world interaction.
- Contextual dialogue and NPC interaction.
- Exploration and travel.
- Quests and consequences.
- Turn-based combat.
- Gathering and resource collection.
- Crafting and professions.
- Inventory, equipment, shops, and economy.
- Save/load and world continuity.

First playable target:
1. Install Atom.
2. Create a character.
3. Enter the initial Wuxia/Murim playable location (Kaifeng is the current vertical-slice proposal, subject to established story continuity).
4. Meet and converse with NPCs.
5. Explore the settlement and nearby locations.
6. Accept and progress a quest.
7. Gather materials.
8. Enter combat and resolve it through the rules/dice engine.
9. Buy, sell, equip, and craft items.
10. Save, close, relaunch, and continue the same world.

Acceptance:
- A complete, repeatable gameplay loop exists.
- No critical action is only a visual mock or hard-coded dialogue result.
- Game state changes persist correctly.
- NPC and world simulation continue independently.
- The rules engine remains authoritative.

Implementation status — 2026-12-28: M3.1–M3.5 implementation and acceptance are integrated through PR #19. The complete Playwright first-playable flow and Windows installer upgrade/save-preservation smoke test passed in PR CI run `52284588714`. Post-merge main CI run `52290613415` passed quality/database, Chromium E2E, standalone build, Windows installer install/upgrade/persistence/uninstall, installer publication, and the required M0 gate. The `v0.4.0.0` M3 development build was subsequently superseded by v0.5.0.0.

Implementation extension — 2026-12-29: Deterministic RIME free-text NPC dialogue is integrated into main through PR #27 as `ca95207b535bf9c2f5b0ac582a1d8cf8aff8e591`, prepared as application v0.5.2.0 (package version 0.5.2). It uses a normalizer, data-driven intent patterns, bounded player/NPC context, authored conditional dialogue graphs, and transactional effect application. Conversation turns persist in SQLite migration 0015; no LLM, hosted model, pretrained model or network inference is required. PR CI run #680 and post-merge main CI run #682 passed all required gates. Main CI published v0.5.2.0 installer `Atom-Setup-v0.5.2.0.exe`; manifest source commit `ca95207b535bf9c2f5b0ac582a1d8cf8aff8e591`, SHA-256 `58e22e9190ff56f7c06d718b0955abd9fa633323e3deaf6bf2e873abb300196b`, size 52,083,791 bytes; anonymous download integrity verification passed.

### M4 — Custom Intelligence

Scope:
- Improve NPC planning and decision quality.
- Expand memory retrieval and contextual reasoning.
- Improve behavioral diversity and long-term goals.
- Evaluate utility AI/GOAP combinations against M2/M3 behavior.
- Experiment with first-party ML/neural models only where measurable need exists; a learned model is optional.
- Build internal scenario generation and evaluation pipelines when the evidence shows they are needed.

Acceptance:
- Improvements are demonstrated against M2/M3 and M4.1 baselines.
- Held-out scenarios and seeds detect overfitting and brittle behavior.
- NPC actions remain feasible and pass through authoritative, transaction-backed commands.
- NPC knowledge and memory remain scoped to what they can observe or learn.
- Game remains functional with any optional learned model disabled.
- No external model or inference service is introduced.

Integrated implementation:
- M4.1 deterministic utility NPC planning and feasibility-aware unscheduled action choice (PR #35).
- M4.2 NPC-scoped episodic memory retrieval and private-knowledge boundaries (PR #36).
- M4.3 deterministic multi-step goal routes, up to four hops, with hourly replanning and authoritative next-hop execution (PR #37).
- M4.4 held-out evaluation using eight additional behavior profiles and 128 deterministic decisions, plus a bounded-route comparison (PR #38).
- M4.5 hunger-aware eating, profession-specific market production, local shortages/events, limited rumor propagation and work/training-based faction effects (PR #39).

Current status — 2027-01-01: M4.1–M4.5 are integrated into main. The latest main commit is `61f04841cf32fa1786667cde4b677c54fed7e7fc`; the M4 gameplay slices are in its history, with M4.5 at `4187c5d198885a7bcd46af6a8fe2887f746c16b5`. M4 is **not yet accepted**: the 128-decision held-out evaluation needs a final evidence review against explicit M2/M3/M4.1 baselines, and the completed planner must be assessed for diversity, robustness and behavior quality rather than treating test count alone as proof of intelligence. A first-party learned model is not required if deterministic behavior meets the acceptance bar.

Before M4 closes, keep remaining living-world gaps visible: the currently seeded NPC roster does not include blacksmiths, fishers or farmers, so those profession output profiles cannot replenish their goods in normal play; fuller production inputs, inter-settlement logistics, household stockpiles, perishable food, seasonal yields, transaction-derived faction budgets, event-triggered quest consequences and a larger NPC population remain later systemic work. These supply gaps are recorded separately in the Depth of Play assessment and must not be described as solved solely because the production function supports those profession names.

### Depth of Play — Item, mastery and consequence foundations (after M4, before M5)

Position: a separate milestone after M4 acceptance and before M5 Content and World Expansion. It does not renumber M0–M6. Complete the work in the following order so that content built later has real item, mastery and consequence systems beneath it.

1. **Item instances.** Replace template-only ownership for equipment and other individually meaningful objects with persistent item instances. Two swords of the same catalog type must be able to have different rating, statistics, durability, maker and provenance. Define stackable materials separately from unique equipment, preserve instance identity through inventory/equip/craft/sell/loot operations, and migrate existing saves safely.
2. **Use-based skill mastery.** Track mastery independently for combat skills, weapon families, gathering and each profession/craft discipline. Progress comes from eligible use, with anti-farming and diminishing/eligibility rules. Mastery is not character level and does not duplicate SRD proficiency or Expertise.
3. **Production quality.** Resolve crafting outcomes from the crafter's relevant mastery, material quality, recipe, tools, technique and production conditions. Use the approved DiceEngine for any roll-based variation. Persist the inputs, roll, result quality and item-instance properties so the result is explainable and reproducible.
4. **Techniques and Qi.** Give each martial path active, original techniques with explicit prerequisites, mastery requirements, Qi costs, action costs, cooldown/recovery rules and authoritative combat effects. Techniques must use the existing action economy and validated combat commands.
5. **Loot, enemies and retreat.** Add encounter drop tables, elite and boss variants, meaningful equipment/material drops, weapon-property-aware enemy attacks (including two-handed/versatile damage and thrown weapons), enemy status-effect attacks and a server-authoritative retreat action with defined risks and consequences.
6. **Event log and titles.** Add a durable, queryable player-deed event log. Titles are earned from verifiable deeds and can grant explicit social, access, teaching, economic or other bounded effects. Title awards and their effects must be persistent, explainable and idempotent.
7. **Hidden quests and classes.** Unlock original hidden quests and martial classes/paths through combinations of behavior, affinity, reputation, discovery and world state. Trigger conditions and unlocks must be server-authoritative, persistent and testable.

Depth of Play acceptance:
- All seven stages are complete in the order above, with regression coverage for existing saves and gameplay.
- Item instances have unique persistent identity; two copies can diverge without corrupting catalog templates or stack quantities.
- Skill mastery is independently persisted and cannot be farmed through repeated no-risk actions; it does not double-count SRD proficiency/Expertise.
- Crafting quality can be explained from its saved inputs and roll record; invalid or impossible recipes/tools/materials are rejected by the server.
- Techniques and Qi use explicit costs, action economy and validated effects.
- Enemy loot, enemy weapon/status behavior and retreat are exercised in deterministic combat integration and browser acceptance tests.
- Event records reproduce earned titles and their effects; repeating an event does not grant duplicate title rewards.
- Hidden unlocks have both positive and negative boundary tests and cannot be granted by client-supplied flags.
- Database migrations preserve all existing v0.5.3.1 saves and the prior character/inventory/economy records.
- Full quality/security/database, production build, Chromium/Firefox/WebKit E2E, Windows installer lifecycle and Required M0 CI gates pass on the final branch head.

Do not expand recipe, quest or enemy counts as a substitute for these foundations. New M5 content must use item instances, mastery, production quality, techniques, loot, titles and unlock rules rather than creating parallel one-off systems.

### M5 — Content and World Expansion

Scope:
- More settlements and regions.
- More sects, factions, and storylines.
- Expanded martial arts and cultivation content.
- Additional professions, recipes, materials, and equipment.
- More enemies, creatures, and encounters.
- More exploration, secrets, and dynamic events.
- Expanded world simulation and content tooling.

Acceptance:
- New content integrates with established systems.
- Content does not bypass rule, dice, persistence, or NPC contracts.
- Regression and simulation tests remain green.

### M6 — Release

Scope:
- Full gameplay and regression validation.
- Performance and simulation stress tests.
- Security review of localhost server, launcher, and browser interface.
- Database migration and backup/restore tests.
- Clean-machine installer/uninstaller acceptance.
- Update-notification acceptance.
- Accessibility and responsive UI review where applicable.
- Release notes, credits, licenses, and final packaging.

Acceptance:
- A clean-machine installation works.
- A complete local save survives restart and application reinstall.
- No automatic update behavior exists.
- All release-blocking tests pass.
- The release version/tag follows the agreed version policy.

## 12. Testing strategy

Testing is required from M0 onwards.

- **Unit tests:** rules, dice, calculations, parsers, domain transitions, AI scoring.
- **Property tests:** dice ranges/distributions, expression bounds, invariants, state transitions.
- **Integration tests:** database transactions, migrations, save/load, domain services.
- **Simulation tests:** many NPCs/world ticks, reproducibility, resource/economy invariants, memory/knowledge boundaries.
- **E2E tests:** installer-to-launch where automation allows, character creation, gameplay loop, restart/persistence, update notification.
- **Build checks:** lint, typecheck, production build, dependency/security review.

Tests must be deterministic where possible. Use seeded test randomness. Keep actual live randomness behind an injectable interface.

## 13. Research sources

Use these official documents as the starting technical references. Re-check current versions and compatibility when implementing a milestone.

1. D&D Beyond — System Reference Document v5.2.1: https://www.dndbeyond.com/srd
2. Creative Commons Attribution 4.0: https://creativecommons.org/licenses/by/4.0/
3. Material UI — Next.js integration: https://mui.com/material-ui/integrations/nextjs/
4. Next.js — Self-hosting: https://nextjs.org/docs/app/guides/self-hosting
5. Node.js — Release schedule: https://nodejs.org/en/about/previous-releases
6. Drizzle ORM — SQLite: https://orm.drizzle.team/docs/sqlite/get-started-sqlite
7. NSIS — License: https://nsis.sourceforge.io/License
8. NSIS — Introduction: https://nsis.sourceforge.io/Docs/Chapter1.html
9. GitHub REST API — Commits: https://docs.github.com/en/rest/commits/commits

### Licensing note

When SRD-derived material is included in Atom, copy the exact attribution statement required by the downloaded SRD 5.2.1 document into the game's credits/legal notices and any other location required by its license. Preserve license notices. Keep original Atom lore and art distinct from SRD-derived material. This plan is not a substitute for a legal review before commercial release.

## 14. Change control

This document is the approved planning baseline. Changes to fixed constraints, AI policy, update policy, rules foundation, dice behavior, roadmap order, or acceptance criteria must be recorded in the decision log and reflected here.

Implementation details may evolve when tests or compatibility evidence require it, but they must not silently reverse a user-approved constraint. The maintained branch register and version policy are defined in:

- docs/BRANCH_AND_VERSION_POLICY.md
- docs/BRANCH_REGISTER.md
- docs/DECISIONS.md

## Approved implementation-priority addendum — 2026-12-27

This addendum clarifies implementation priorities and supersedes any interpretation that artwork is an immediate implementation requirement.

### Priority order
1. Story and world coherence.
2. Character progression and meaningful player agency.
3. Functional game systems and interactions.
4. Stability, persistence, data integrity, and security.
5. Playability and testable gameplay loops.
6. Visual polish and artwork only when gameplay is stable and explicitly scheduled.

### UI and styling policy
- Use standard MUI v9 components as the default UI building blocks.
- Prefer MUI components, props, variants, slots, theme settings, and composition.
- Keep custom CSS to the minimum necessary.
- Component customization is allowed when required for a concrete usability, functionality, or accessibility reason.
- Do not introduce a competing component framework.
- Artwork, character illustration, scenery, animation, and asset production are not M0 priorities.

### M0 local-install acceptance
M0 is not complete until a Windows installer can be built and tested in CI, installed on a clean Windows environment, launch the application in the normal browser, bind only to loopback, initialize and use local SQLite, survive stop/restart, and preserve player data on uninstall. The produced installer must also be installed and tested locally by the user before M0 is declared complete.

### M0 CI acceptance
The required GitHub Actions workflow covers dependency resolution, lockfile validation, dependency vulnerability audit, lint, strict TypeScript checking, unit tests, database migration/integration tests, production standalone build, Chromium browser E2E, Windows native SQLite compatibility, NSIS packaging, installed-app launch, health checks, restart, and uninstall data preservation. CI success must be verified against the final branch head before merge.
