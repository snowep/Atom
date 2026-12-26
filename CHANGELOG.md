## [0.3.4.1] - 2026-12-26

### Release compatibility
- **Version reporting:** Atom now identifies this build as v0.3.4.1 while retaining package version 0.3.4 for Node tooling and older update-discovery compatibility.

### Save compatibility
- No gameplay, balance, database migration or save-format changes are included. Existing journeys remain compatible.

## [0.3.4.0] - 2026-12-25

### Player experience
- **Combat feedback:** Dice rolls now show their final result consistently, including when combat resolves from the World view.
- **Character controls:** Improved touch-target sizing and interaction coverage across Character Studio, settings and market controls.
- **Game interface:** Refined the Jianghu game shell and navigation structure while preserving existing gameplay flows.

### World and NPCs
- **NPC conversations:** Improved dialogue replies, intent handling and memory behavior so conversations better reflect the active character and world context.
- **Living world:** Centralized NPC identity across the world simulation to reduce duplicate or conflicting actor records.
- **Developer simulation:** Added deterministic, seeded headless NPC simulation and JSONL trace export for reproducible balancing and future policy evaluation.

### Combat
- **D20 rolls:** Corrected D20 geometry and resting-face orientation, with reliable advantage/disadvantage selection, reduced-motion behavior and roll audio feedback.

### Performance and reliability
- **Accessibility and performance:** Improved responsive controls, deferred secondary interface modules and strengthened browser-level regression coverage.
- **Save diagnostics:** Added save-read logging to improve diagnosis of local persistence issues.

### Compatibility
- No save-format migration is introduced by this release. Existing player saves remain on their current schema.

## [0.3.3.0] - 2026-12-23

### Player age and life stages
- Persist a canonical birth game-minute and derive player age from the shared 3× world clock.
- Display age and life stage in the character progression profile.
- Record each crossed life-stage boundary once in the Chronicle.
- Migrate existing saves to a deterministic 18-year-old baseline without discarding character progression.

### Compatibility
- Local save format advances from v17 to v18. Existing saves migrate automatically; no manual export/import is required.

## [0.3.2.2] - 2026-12-23

### Ink-wash scenery
- Reworked all ten regional landscapes with softer layered mountain ridges, atmospheric depth, subtle paper grain, and mist inspired by traditional Chinese ink-wash painting.
- Added softly lit sun and moon discs, ink contours, and dry-brush mountain details while keeping modular characters, architecture, creatures, and props crisp.
- Refined the loading illustration with drifting watercolor mist and a soft lantern glow.

### UI correctness
- Failed market actions now keep their error feedback visible without invoking the parent world-update/save path.

### Compatibility
- No save-format, character-progression, or gameplay-rule changes.

## [0.3.2.1] - 2026-12-23

### Journey reset
- Clearing or replacing a local journey now also deletes persisted NPC conversation history and related memories from the previous session, so a new character starts with a clean NPC chat history.
- Added regression coverage for clearing both NPC conversations and derived promise memories during the local database reset.

### Compatibility
- No save-format or gameplay-rule changes. Existing character save structure remains compatible.

## [0.3.2.0] - 2026-12-23

### Accessibility and responsive behavior
- Changed the recent-events history to a non-live reading region and added a single polite status announcement for the newest event only.
- Added a 44px minimum target for small MUI buttons, icon buttons, list buttons and tabs on coarse-pointer devices.
- Kept the Talk action at 44px and made the permanent navigation drawer fluid on mobile and clamped between 220px and 248px on desktop.
- Added end-to-end coverage for the tracked-quest banner, regional encounter prompt and journal announcement semantics.

### Performance and view structure
- Deferred campaign tools until the Tools & account accordion is opened.
- Lazy-loaded character creation, story campaign view, story artwork, loading artwork, quest board, world aftermath, progression, faction governance and combat controls. Existing dynamic world, map, codex, character, campaign journal and chronicle panels remain split.
- Extracted the quest board into its own view module and removed the permanently disabled legacy featured-scene block.
- Kept the deterministic world tick in its existing isolated, unit-tested module. Extracted the quest board, story campaign and aftermath presentations from the root orchestrator; state transitions remain in the game coordinator.

### Theming
- Centralized repeated map, route, vignette, portrait, quest and action-panel presentation colors into documented Jianghu art CSS tokens.
- Replaced repeated hard-coded color literals in map, character-frame and scene components with those tokens. Authored Canvas sprite palettes remain deliberately defined with their artwork.
- Scoped the reduced-motion CSS suppression to opt-in decorative `.atom-motion` elements, preserving immediate control feedback. Documented the main landmark’s programmatic-focus override and retained its keyboard `:focus-visible` ring.

### Audit verification
- Confirmed the tracked-quest banner and regional encounter card are currently visible in the World view. Added stable test IDs and regression coverage rather than creating duplicate panels.
- Preserved the save-recovery flow, gameplay simulation and existing character/save data contracts.

## [0.3.1.0] - 2026-12-23

### UI health and accessibility
- Restored the tracked-quest banner and ambient encounter/combat panel; both were hidden despite containing active player guidance and controls.
- Lazy-loaded the Jianghu map, world panel, codex, campaign journal and chronicle so secondary views are split from the initial client bundle.
- Extracted wall-clock living-world advancement into a dedicated tested simulation module; the root game component now owns only tick scheduling.
- Consolidated authored character, landscape and map illustration colors into documented art tokens while keeping interface colors on semantic MUI tokens.
- Limited journal live-region announcements to additions and text changes, raised NPC Talk targets to 44px, and made sidebar columns fluid at intermediate widths.
- Scoped reduced-motion CSS to explicitly marked motion elements and restored a visible focus-visible fallback for the main landmark.

## [0.3.0.1] - 2026-12-23

### A complete code-drawn Jianghu art foundation
- Added a modular TypeScript Canvas character painter with separate body build, face, eyes, hair, inner robes, outerwear, waist sash, headwear, accessories, weapon, backdrop and expression parameters.
- Added six reusable character poses: standing, walking, combat-ready, attack, meditation and sitting. NPC roles reuse the same painter with distinct authored clothing, hair, equipment and expression presets.
- Replaced the generic CSS character silhouette with pixel-art Canvas rendering when no registered layered WebP character pack is available. Existing WebP composition remains supported.
- Added a ten-region illustrated Jianghu atlas with parchment texture, mountain ridges, pine belts, rivers, contour details, trails and current-region highlighting. The existing world graph still controls which destinations can be selected.
- Added reusable pixel architecture and scenery: sect pavilion, red gate, stone bridge, lantern post, sakura tree, sect banner, weapon rack and herb shelf. The ten local scenes now combine these assets with their existing terrain, NPCs, creatures and gathering props.
- Added pixel item sprites for herbs, spirit grass, ore, wood, healing pills, Qi pills, swords, jade, scrolls and coins. Character Studio inventory now uses the sprites.
- Added an original Jianghu pixel emblem to the application header and a character preview to the character-creation review step.

### Rendering and compatibility
- Artwork is drawn from TypeScript Canvas primitives. No third-party art, generated image files or new dependencies were introduced.
- Pixel rendering disables image smoothing for crisp edges and uses deterministic authored shapes and palettes.
- Existing saves, character-part IDs, gameplay rules, campaign state and database schema remain unchanged.
- Added automated painter tests for character variants and poses, all ten map markers, item icons, environment pieces and the brand emblem.
- Set the package semver to `0.3.0` and the application release to `0.3.0.1`. The patch component preserves update compatibility with existing `0.2.0.5` installations while delivering the major feature milestone.

## [0.2.0.5] - 2026-12-23

### Security and integrity audit
- Verified authenticated access on NPC memory writes and AI Brain provider routes.
- Verified provider URL restrictions reject unapproved and private-network destinations.
- Verified campaign turn assignment and member departure serialize through campaign-row locks.
- Verified campaign deletion removes actions, invitations and memberships in one transaction.
- Verified deterministic world rebuilds respect custom seeds and duplicate NPC memory events return the persisted record.
- Verified local save clearing removes associated world events, updater stash restoration targets the exact stash, and campaign world merges deep-clone shared state.
- Confirmed the retired pixel-asset generator and unused root character SVG are absent. The shared checksum implementation remains centralized; no duplicate helper was reintroduced.

### Validation scope
- The existing core suite reports 412 passing tests; typecheck and lint were reported clean.
- Playwright E2E, load testing and OAuth credential-flow testing were not included in this audit.

### Compatibility
- No gameplay rules, progression, save format or database schema changes.

## [0.2.0.4] - 2026-12-23

### More reliable world and campaign state
- **Consistent world recovery:** Rebuilding the Jianghu now respects supplied simulation seeds, so custom replay scenarios produce the intended deterministic starting state.
- **Cleaner new journeys:** Clearing a local save also removes its associated world history, preventing events from a previous journey from appearing in a fresh game.
- **More dependable NPC memories:** Repeated memory events resolve to the already-saved record instead of returning a duplicate that was never inserted.
- **Safer campaign synchronization:** Shared campaign state is copied before merging, preventing later edits from mutating the original saved state.
- **Safer local updates:** The updater verifies the exact backup it created before removing it, protecting unrelated Git stashes.

### Security and multiplayer integrity
- Authenticated NPC memory writes and restricted AI Brain requests to approved secure provider hosts.
- Serialized campaign turn, membership and deletion changes to prevent conflicting updates and incomplete cleanup.
- Reused the shared save checksum implementation for consistent integrity checks.

### Compatibility
- No gameplay rules, character progression, or save format changes. Existing journeys and campaign data are preserved.

## [0.2.0.3] - 2026-12-23

### Safer connections and multiplayer reliability
- **Safer optional AI Brain connections:** Requests to the AI Brain now require an authenticated session, and provider connections are limited to supported secure HTTPS services. Arbitrary destinations and local network addresses are rejected.
- **More reliable campaign actions:** Campaign turns, invitations and deletions now apply their related changes together, reducing the risk of conflicting updates or partially completed actions.
- **Clearer recovery diagnostics:** Server-side logs retain the underlying error details while the game continues to show safe, player-friendly error messages.

### Compatibility
- No gameplay rules, character progression, or save format changes. Existing journeys and campaign data are preserved.
 
## [0.2.0.2] - 2026-12-23

### Save reliability
- **Local save recovery:** Atom now safely resumes database migrations when an existing NPC memory table is present but its migration record is missing. Existing NPC memories and saved journeys are preserved; players do not need to delete or reset local save data.

### Compatibility
- No gameplay rules, character progression, or save format changes. This hotfix repairs migration recovery for existing local databases.

## [0.2.0.1] - 2026-12-23

### Presentation
- Replaced the saved-journey restore skeleton with original Canvas pixel artwork drawn entirely from TypeScript primitives.
- Added a dusk-lit Jianghu mountain valley with a distant monastery, bridge, river, bamboo, pine trees and a lone wandering swordsman.
- Added gently drifting mist and a lantern shimmer; animation automatically stops when the device requests reduced motion.
- Kept the loading scene local, deterministic and independent of external image assets or network requests.

### Compatibility
- No save schema, gameplay rules, character assets or progression data changed.
- The package manager version remains three-part at 0.2.0; Atom's player-facing application version is 0.2.0.1.

## [0.2.0] - 2026-12-23

### Living world
- Persisted the autonomous world clock, actor state, needs, schedules, relationships, memories and decision cursors in save format v17.
- Added bounded offline catch-up and deterministic ten-minute real-time inactivity damage during active combat.
- NPCs, monsters, wildlife and faction agents now move, rest, forage, interact, retreat, injure, flee and die through one seeded simulation.
- Settlement attacks and individual resident outcomes are conditional and reproducible; NPC deaths and disappearances can alter dependent quest branches.
- Preserved legacy v16 world state during migration, including recorded deaths, missing NPCs and threat progress.

### Narrative-first gameplay
- Added a Dungeon Master world view with current-location narration, visible people, contextual details and reachable travel.
- Added natural-language action parsing over authored deterministic actions and existing world state.
- Added persistent quest acceptance, objectives, progress, rewards and claiming.
- Added the Willowbank aftermath view and downloadable Chronicle memorial export.

### Presentation and audio
- Reworked the responsive MUI v9 shell with persistent desktop navigation, mobile navigation, contextual NPC/location/supply details and a controlled narrative reading width.
- Added procedural Canvas pixel-art scenes for the ten Jianghu locations.
- Added native Web Audio controls, UI and dice feedback, combat cues, arrival cues and procedural ambience.
- Preserved existing character creation and progression flows.

### Compatibility
- Migrated persisted living-world state from v16 to v17 without resetting recorded outcomes.
- Kept deterministic simulation reducers authoritative; no AI runtime controls combat, death, resources or quest state.

## [0.1.24] - 2026-12-22

### Dice presentation
- D20 results now animate through a short shake, tumble and settle sequence before the final face is highlighted.
- Roll totals, modifiers, difficulty and outcomes remain readable throughout the animation. Success and failure use distinct result colors.
- The animation respects the device’s reduced-motion preference and safely cancels when a newer roll replaces it.

## [0.1.23] - 2026-12-22

### NPC dialogue grounding
- Free-text questions about named people now resolve against the speaking NPC’s authored knowledge. Lin Yueqin correctly identifies Lin Zhaoyu as her grandson; Mei Qinglan recognizes him as her apprentice.
- The optional AI Brain is now constrained to reword Atom’s deterministic response. Rewrites that switch narration into first-person or pronoun-led action beats, or remove a named person from the factual reply, are rejected and fall back to Atom’s original wording.
- No character-state, campaign-state or save-format changes. No database migration.

## [0.1.22] - 2026-12-22

### Accessibility and usability
- Added a keyboard-accessible skip link so players can move directly to the game content.
- Improved character-choice semantics and accessible quest progress descriptions.
- Added a loading skeleton while a saved journey is being restored.

### Performance and presentation
- Coalesced rapid save changes into one browser and database write after a short idle period.
- Paginated Chronicle entries so long journals do not render every record at once.
- Reused theme colors for dice and map controls.
- Memoized derived character statistics and stabilized the shared-campaign refresh callback to avoid unnecessary recalculation and heartbeat restarts.

### Narrative-first play
- The World view now uses a single reading column instead of the old 8/4 dashboard split. A compact status strip keeps health, stamina, Qi, level, day/time and location visible while the permanent navigation drawer has become a slide-out menu.
- A scrollable recent-events log keeps the latest twelve Chronicle entries in view, with new entries appearing at the bottom. Story text has a larger type scale and a controlled reading width.
- Map and NPC panels now stack in the main play column; character resources no longer compete with the story in a permanent right rail.

### NPC conversations
- NPC chat accepts ordinary free-text messages. Unclassified messages receive a deterministic in-world response instead of being rejected for not matching a prepared topic.
- Suggestions remain optional. First meetings offer broad social prompts; more specific local hints appear only after the player has learned the NPC's identity or built a relationship. Hints reflect local knowledge and nearby resources without revealing hidden quests or rewards.
- Work, rumours, persuasion, insight and intimidation still use authored dialogue and Atom's deterministic D20 and relationship rules. Ordinary conversation does not mutate world state.
- Recent NPC exchanges are restored from NPC-scoped conversation memory when available. The optional AI Brain remains disabled by default and cannot control game state.

### Save reliability
- Browser backups are written immediately after a save changes; SQLite writes remain briefly debounced to coalesce rapid updates.

### Compatibility
- No save format changes or database migration. Existing journeys remain compatible.

# Jianghu Player Changelog

## [0.1.21] - 2026-12-22

### Save integrity
- Cloud character saves and multiplayer campaigns now use one shared integrity check, keeping verification consistent across character upload, campaign creation, campaign actions and invitation joins.
- Existing characters and campaigns remain compatible. No database migration or save reset is required.

## [0.1.20] - 2026-12-22

### A narrative Dungeon Master
- The World view now opens with a second-person scene: who you are, where you have arrived, what the place looks and feels like, and what is happening around you.
- The scene, visible NPC roster, local route map, campaign objective and Chronicle memories are derived from the same saved world state. NPC names and occupations remain hidden until the existing discovery checks reveal them.
- A natural-language action composer understands common instructions for looking around, opening the map, travelling along connected routes, speaking to named or present NPCs, following story choices, gathering, training, cultivating, resting and acting in combat.
- Unsupported or ambiguous instructions are rejected instead of changing the world or inventing a response. NPC free-text replies still use authored dialogue, deterministic intent recognition and the existing Persuasion, Insight and Intimidation checks.

### The Missing Herbalist campaign
- The playable story scope is focused on one campaign: rescue Lin Zhaoyu and bring him home.
- Lin Yueqin now gives the apprentice's last known route through an actual NPC conversation. Her answer updates the campaign stage, her relationship memory and the Chronicle together.
- The Ruined Moon Shrine now has one campaign boss, the Iron-Tusk Boar King. Its encounter uses D20 initiative, attacks, guard, dodge, movement, martial techniques, saving throws and conditions.
- Defeating the Boar King records the victory, marks Lin as rescued, updates Lin's memory and unlocks the escort-home objective. The apprentice remains absent from public NPC schedules until the rescue flag is recorded.
- Stories and Quest Journal are scoped to this single campaign and objective for the vertical slice. Existing character stats, character creation, equipment, cultivation, market services and save compatibility remain intact.

### Optional AI Brain
- Added an optional, disabled-by-default OpenAI-compatible dialogue provider. Atom still resolves topics, skill checks, relationships and world effects locally; the provider can only rephrase authored NPC dialogue.
- Added configurable provider URL, model, response budget, temperature and memory depth. API keys stay in browser session storage and are restored after a page reload without entering persistent settings.
- Added append-only, NPC-scoped SQLite conversation memory for witnessed exchanges, relationship changes and explicit player promises. Memory remains available when the provider is disabled.
- Provider failures and malformed responses fall back to the deterministic authored reply. Retrieved memory and conversation text are treated as untrusted prompt data.

### Save compatibility
- Character saves remain compatible without reset. A SQLite migration adds the separate NPC-memory event table; existing character progression and campaign state are preserved.

## [0.1.19] - 2026-12-22

### Factions and the living world
- The Character view now shows your faction rank and reputation alongside territorial controllers, pressure and stability, so changes in local control are visible without opening the Chronicle.
- Positive conversations with members of your selected faction can improve standing when the NPC's faction identity exactly matches that affiliation; unrelated sect and local identities are not silently conflated.

### NPC conversations
- Talking to an NPC opens a conversation with several response choices: ask about work, rumours, faction ties or local history, or pursue a more personal discussion when trust allows.
- Persuasion, Insight and Intimidation options now resolve through deterministic D20 checks. Their outcomes update NPC memories, trust and the Chronicle; Intimidation can damage a relationship even when successful.
- Rumours remain discoverable through conversation, while concealed names and occupations still require their separate checks.
- The conversation composer accepts typed replies up to 240 characters, filters prepared lines as you type, and suggests follow-up questions based on the NPC's last answer. Ambiguous or unsupported text is rejected without inventing an NPC response.

### Living-world requests
- The Quest Journal can generate optional requests from current NPC trust and territorial pressure.
- Acceptances are saved. A relationship request becomes claimable after trust improves; a territory request becomes claimable after pressure falls or control changes. Rewards are granted only after the objective is verified against the saved world.

### Character progression
- The Character view now shows class and profession paths whose authored requirements are met, and the next cultivation realm's breakthrough criteria.
- Eligible classes can be adopted and eligible professions added. Unlocks and path changes are saved and recorded in the Chronicle.

### Tactical combat
- Feint is available as a once-per-round bonus action. A Deception D20 check against the target's defence can grant advantage on the next attack that round.
- The existing initiative order, tactical movement, opportunity attacks and multi-enemy encounters remain intact.

### Save compatibility
- No save reset or database migration. New request state uses the existing persisted progress map; existing single- and multi-enemy encounters retain their current save format.

## [0.1.15] - 2026-12-22

### Local factions and community decisions
- Take practical local actions in Willowbank, the roads, the market, the river town and Azure Mountain Sect.
- Organize relief, patrol dangerous routes, mediate disputes and submit a sect petition. Actions spend coins or stamina and use visible Persuasion or Survival checks where appropriate.
- Successful actions change local territory pressure, stability and faction standing. Results are recorded in the journal and world-event history.
- Each action is limited to once per in-game day at its location, so local influence cannot be increased by repeatedly tapping the same control.

### Compatibility
- Existing saves remain compatible. The release reuses the current territory, faction, journal and world-event fields; no database migration or reset is required.

## [0.1.14] - 2026-12-22

### Group encounters and individual initiative
- Group encounters support two to four opponents, each with independent health, Armor Class, attack profile, position and initiative roll.
- The initiative display lists every combatant in order. Enemies ahead of the player resolve their opening turns before the player acts; the remaining enemies resolve in initiative order after the player's action.
- Select a living target from the encounter panel. Weapon attacks and martial techniques apply to that target; defeating one opponent does not end the encounter while others remain.
- Each adjacent opponent has its own reaction. Moving away can provoke separate D20 opportunity attacks from multiple enemies.
- Enemies close distance and attack during their own turns. Individual attack rolls, modifiers, AC targets and damage are recorded in the combat exchange.

### Compatibility
- No database migration or save reset. Existing single-enemy encounters keep their previous save shape and behavior; group-specific state is optional.

## [0.1.13] - 2026-12-22

### Tactical movement and opportunity attacks
- Combatants now begin at 5-foot melee reach, with 30 feet of movement available each round.
- Advance and retreat movement can be used before the round's combat action. Moving away from an enemy within 5 feet provokes a D20 opportunity attack.
- An enemy can spend only one opportunity-attack reaction per round. Its reaction refreshes after the enemy's turn.
- Basic attacks and martial techniques are blocked beyond 5-foot melee reach; move back into range before striking.
- The combat panel shows current distance and remaining movement, and exposes opportunity-attack dice and damage.

### Compatibility
- No save migration or reset. Older active encounters receive safe defaults for distance, movement and reaction availability.

## [0.1.12] - 2026-12-22

### Initiative decides the opening turn
- Combat initiative now affects play, not just the encounter display. A faster enemy takes its opening turn immediately; a faster player acts first.
- Enemy-first openings use a visible D20 attack roll, Armor Class comparison, damage dice and critical-hit result. Damage and armor durability are saved immediately.
- The encounter remains on round one after the opening enemy action, so the player receives their first turn without losing a round.
- Existing encounter saves remain compatible; older encounters without initiative data continue using the normal player-first flow.

### Compatibility
- No database migration or save reset. Initiative and the opening strike use the existing deterministic seed and combat resolver.

# Jianghu Player Changelog

## [0.1.11] - 2026-12-22

### D&D-style NPC discovery and combat choices
- Selected NPC names and occupations begin partially concealed. Persuasion checks reveal names; Insight checks uncover occupations. Each discovery is saved independently.
- Combat now offers basic weapon attacks, learned martial techniques, Guard, Dodge, healing/Qi consumables, and Retreat instead of a lone repeatable attack action.
- Attacks use D20 rolls against enemy Armor Class, weapon damage dice and critical hits. Dodge imposes disadvantage on the incoming enemy attack; consumables use the turn and do not bypass the enemy response.
- Existing story skill checks retain proficiency, expertise, advantage and disadvantage rules.

### Saves and compatibility
- Identity discovery uses existing save flags; combat actions extend the existing encounter resolver. No database migration or save reset is required.

## [0.1.10] - 2026-12-22

### NPC identity and learning
- **Distinct NPC names and origins:** Willowbank, Azure Mountain, merchant, river-road, Qiao, Mo, Shen, Mu, Lian and Yan family lineages now have authored names and family backgrounds. Existing NPC IDs and relationships remain unchanged.
- **NPC learning foundation:** NPCs retain experience and knowledge from their lives and interactions. Their traits and knowledge can develop through deterministic world events and shared lessons without AI-generated decisions.

### Saves and compatibility
- **Existing saves remain compatible:** NPC identity changes affect authored display text only. NPC IDs, schedules, quest flags, relationships and persisted learning state remain stable.

## [0.1.9] - 2026-12-22

### Gameplay and content
- **Clearer quest progress:** The World dashboard shows the active or next available request, its objectives, progress and the next useful action.
- **Finite local gathering:** Each resource location has four successful harvests per in-game day. Depleted stocks return on the following day, so gathering remains useful without becoming unlimited.
- **Automatic story checks:** The game applies advantage or disadvantage from authored preparation and character condition. The player no longer chooses a skill, difficulty or roll mode manually.
- **Focused NPC conversations:** Talk, rumour and personal-story actions open an authored dialogue panel. Successful rumour conversations record the NPC-specific story-unlock flag.
- **Less crowded activity controls:** Gathering and current objectives remain prominent; secondary activities are grouped under a collapsible section.

### Save compatibility
- **Existing saves remain compatible:** Daily gathering counts use the existing progress record. No database migration, save reset or new dependency is required.

## [0.1.8] - 2026-12-21

### Combat and martial progression
- **D20 weapon attacks:** Encounters now resolve attacks against enemy Armor Class. Each weapon uses its own damage dice, critical hits roll additional damage dice, and weapon mastery grants proficiency or expertise bonuses.
- **Readable encounter order:** Combat displays the deterministic initiative order so you can see who has the opening advantage.
- **Enemy intent and defenses:** Enemy condition attacks show their saving-throw ability and difficulty. Bleeding, poison, crippled and exposed effects are applied only when the corresponding D20 save fails; Guard adds a defensive bonus.
- **Death and recovery:** Reaching 0 HP starts persisted death saves instead of silently ending the fight. A natural 20 restores 1 HP, three successes stabilize the character, and three failures permanently end the journey. The memorial screen lets you export the final save before creating a new character.

### Saves and compatibility
- **Existing saves remain compatible:** Initiative and death-save data are optional additions to combat state; no database migration or save reset is required.

### Current combat scope
- Encounters remain single-enemy and use a simplified alternating action loop. Full tactical movement, multi-enemy turn sequencing and bonus-action/reaction controls remain unfinished and will be addressed in subsequent work.

## [0.1.7] - 2026-12-21

### Gameplay and content
- **A fuller Missing Herbalist story:** Follow Lin's search for moon-herb bulbs from Willowbank into Whispering Bamboo Forest and the ruined shrine. The boar encounter is tied to its disturbed feeding patch, and Lin's choice to take an unsafe path has a clear personal reason.
- **Meaningful D20 decisions:** Use Survival to read the trail, Perception to recover it through Lin's red-thread markers, Athletics to draw the boar away, or Medicine to treat Lin's ankle. Successes and failures create different routes and outcomes.
- **Recoverable setbacks:** A lost trail can be searched again, and a failed rescue sends you back to prepare rather than falsely marking Lin safe. Treatment consumes a herb whether it succeeds or fails.
- **Village relationships respond:** Lin, his grandmother and Mei have different aftermath dialogue depending on how the rescue and treatment ended.

### Saves and compatibility
- **No save schema changes:** Existing characters and local saves remain compatible.

## [0.1.6.1] - 2026-12-21

### Updates
- **Compatibility with older installations:** Builds from v0.1.5 can now recognize and install the v0.1.6 update. The package version remains on the matching three-part release number while Atom reports the hotfix version.
- **Version discovery regression coverage:** Release checks now verify that the three-part package version remains discoverable to older updater builds while the game uses its four-part app version.

### Saves and compatibility
- **No save schema changes:** Existing characters and local saves remain compatible.

## [0.1.6] - 2026-12-21

### Updates
- **Clearer update reviews:** Update details begin with a concise summary and grouped categories. The complete change list remains available when you need it.
- **More dependable release handling:** Atom recognizes four-part hotfix versions such as 0.1.6.1, so compatible fixes can be released and compared without skipping the main feature version.

### Gameplay and rules
- **Story skill checks:** Authored choices can now call deterministic D20 checks with a named skill and difficulty class. Success and failure can lead to different story outcomes, and the result is recorded in the journal.
- **A first tested skill-check story path:** The Azure Mountain forms trial uses an Acrobatics check, with the dice result presented through the existing roll interface. The saved seed keeps the result reproducible.

### Saves and compatibility
- **No save schema changes:** Existing characters and local saves remain compatible.

This file records changes visible to players. Every published app version must have an entry.
Write release notes in plain language: what changed, where players can find it, and what they can now do.
Do not list commit hashes or internal implementation details here.
Group related fixes and implementation work into a small number of meaningful player outcomes. Do not create a changelog bullet for every commit, pull request, refactor, or test.

## [0.1.5] - 2026-12-21

### Saves and recovery
- **Safer save recovery:** If the newest local snapshot is damaged, Atom restores the newest valid snapshot and explains what was recovered. The original damaged data remains available for export.
- **Database outage protection:** If the local database cannot be read, Atom no longer treats that failure as a missing character or silently starts a new one. You can retry or continue from a valid browser backup.

### World
- **Persistent foraging consequences:** Gathering herbs updates the regional resource record as well as the character's inventory. The result survives restart and can be replayed without duplicating the harvest.
- **Predictable world recovery:** Regional resource regrowth and personal discoveries rebuild consistently from the event history.

### Rules
- **More consistent D20 checks:** Advantage and disadvantage cancel when both apply and repeated sources do not stack. Natural 1s and 20s on ability checks and saving throws still compare the total against the difficulty class.

### Interface
- **Clearer character workspace:** Detailed character information and inventory live in Character Studio instead of crowding the World dashboard. Save, update and account utilities are grouped together.
- **Improved navigation and accessibility:** Progress indicators have accessible names, and desktop/mobile navigation follows semantic list structure.

### Compatibility
- **No save format changes:** Existing characters and local saves remain compatible.

This file records changes visible to players. Every published app version must have an entry.
Write release notes in plain language: what changed, where players can find it, and what they can now do.
Do not list commit hashes or internal implementation details here.
Group related fixes and implementation work into a small number of meaningful player outcomes. Do not create a changelog bullet for every commit, pull request, refactor, or test.

## [0.1.4] - 2026-12-21

### Character creation
- **Guided character creation:** Build your character through seven focused steps covering identity, background, martial path, calling, allegiance, attributes and final review.

### Updates
- **Local update controls:** Check for Updates and Install are available in Character Studio and communicate with the local updater.
- **Safer installs:** Local changes are preserved during updates; installs are blocked when local history has diverged or release versioning and notes are incomplete.

### Saves and compatibility
- **No save format changes:** Existing characters and saves remain compatible.

## [0.1.3] - 2026-12-21

### Gameplay
- **Complete Missing Herbalist story:** Follow Lin's trail from Willowbank through Whispering Bamboo Forest to Ruined Moon Shrine, make a rescue or treatment decision, and return to the village. Choices are available only at their required locations, and your decisions affect rewards, resources, relationships, and the village.

### Updates
- **Safer local update recovery:** The updater restores the exact local-work backup it created instead of risking a different, newer Git stash. If restoration conflicts, the backup is preserved for recovery.
- **More reliable update installation:** Updates are checked against the `main` release line and the exact version and changelog you reviewed are revalidated before installation. Duplicate update requests are rejected instead of being queued concurrently.

### Saves and compatibility
- **No save format changes:** Existing characters and saves remain compatible.

## [0.1.2] - 2026-12-21

### Updates
- **Clearer version reporting:** The game now reports its installed version from the package metadata and no longer displays an outdated hard-coded version if that metadata cannot be read.
- **More reliable update notes:** Release notes are matched against the exact semantic version, including consistently formatted headings and categories, so the update dialog does not silently miss valid notes.
- **Safer version comparison:** Version components are compared without numeric precision loss, preventing incorrect update decisions for large version values.

### Saves and compatibility
- **No save format changes:** Existing characters and local saves remain compatible.

## [0.1.1] - 2026-12-20

### Player experience
- **Readable version number:** The game now displays a simple version such as v0.1.1 instead of exposing a source-control commit hash. Players can identify which build they are running.
- **Explained updates:** The update dialog now groups changes by category and explains their practical effect, so players can decide whether to install an update without interpreting developer commit messages.
- **Safer update review:** An update is blocked when its version has not been increased or its player-facing release notes are missing. This prevents undocumented changes from being presented as a finished player update.

### Gameplay and saves
- **No gameplay or save changes:** This release changes version identification and update communication only. Existing characters and saves are unaffected.
