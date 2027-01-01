# Atom — Decision Log

This file records decisions that define the approved Atom planning baseline. New decisions must include date, status, context, decision, and consequences. Do not silently reverse an approved decision in code or later documentation.

## DEC-001 — Local-first browser architecture

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Atom is a web application built with React, Next.js App Router, TypeScript, and MUI v9. A local Node.js server provides application/game services and SQLite persistence. The browser is the game client.
- **Constraints:** No Electron, Tauri, or embedded browser wrapper. Initial play is local single-player.
- **Consequences:** Build and validate the local launcher, server lifecycle, browser launch, localhost security, and Windows packaging as foundational capabilities.

## DEC-002 — Windows installer is part of M0

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Provide a Windows installer from the foundation milestone. Package a validated Node.js LTS runtime so players do not need to install Node.js separately. Use NSIS as the current installer-tool selection, subject to auditing the license of each included component/plugin.
- **Consequences:** Application files must be separate from player data. Uninstall preserves player data by default. Test clean installation, upgrades by manually running a newer installer, and uninstall/data retention.

## DEC-003 — GitHub update notification only

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Atom checks GitHub main for newer build/version information and displays an update notification. It does not automatically update.
- **Prohibited:** No automatic git pull, package download, installation, file replacement, database migration as a background update, restart, or rollback.
- **Consequences:** Embed installed version and source commit metadata. Provide startup and manual checks. Network failure must not affect gameplay. The player chooses whether to visit GitHub and manually obtain/install an update.

## DEC-004 — No external AI models or inference services

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Exclude llama.cpp, external LLMs, hosted model APIs, pretrained external model weights, and third-party AI inference services.
- **Decision detail:** First implement deterministic NPC/game intelligence. If more intelligence is needed, build Atom-specific algorithms and, only if justified, custom neural networks/models from scratch using Atom-generated training/evaluation data.
- **Authority boundary:** AI may propose or select validated actions, but the game/rules engine owns all authoritative state and outcomes.
- **Consequences:** The game must remain fully playable with any optional learned model disabled. M4 evaluates measurable improvement; it does not require an LLM or neural network merely for its own sake.

## DEC-005 — D&D SRD 5.2.1 as rules foundation

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Use the official D&D System Reference Document v5.2.1 as the mechanical reference, with the required CC-BY-4.0 attribution and license compliance.
- **Constraints:** Use only content included in the selected SRD. Do not assume the SRD grants rights to content from the full D&D books or protected settings/characters.
- **Adaptation:** Present mechanics through Atom's original Wuxia/Murim vocabulary and world while keeping the adapted rule calculations testable and traceable.

## DEC-006 — Use the complete polyhedral dice set

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Implement d4, d6, d8, d10, d12, and d20, plus percentile d100 using two d10s. Support d3 by the appropriate d6-based procedure when a selected rule calls for it.
- **Decision detail:** Do not force every mechanic onto d20. Use the die/expression required by the relevant rule for checks, attacks, damage, healing, recovery, tables, and other outcomes. Do not invent dice when a rule specifies a fixed value.
- **Consequences:** A central DiceEngine is required in M1. It must parse safe dice expressions, preserve individual results/modifiers, support rule-specific procedures, use injectable random sources, and have deterministic tests.

## DEC-007 — Satisfy/Overgeared is a design reference, not content to copy

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Use high-level design inspiration from Satisfy for living-world simulation, professions, progression, NPC participation, crafting, economy, discovery, and player agency.
- **Constraints:** Atom's setting, story, characters, dialogue, locations, factions, items, and original content remain its own. Preserve established Atom Wuxia/Murim canon when available.
- **Consequences:** Design systems around Atom's world rather than importing another work's narrative or proprietary content.

## DEC-008 — Original M0–M6 milestone order

- **Date:** 2026-12-27
- **Status:** Superseded in sequencing detail by DEC-011 on 2027-01-01; the original milestone definitions remain valid.
- **Decision:** The original approved core sequence was M0–M6:
  - M0 Foundation.
  - M1 Character and Rules Engine.
  - M2 Living World.
  - M3 Gameplay / First Playable.
  - M4 Custom Intelligence.
  - M5 Content and World Expansion.
  - M6 Release.
- **First playable target:** End of M3. The player installs Atom, creates a character, enters the initial Wuxia/Murim location, meets/converses with NPCs, explores, quests, gathers, fights, buys/crafts, saves, and reloads a persistent world.
- **Consequences:** Do not delay M3 waiting for machine learning. M2 must already provide deterministic working NPC/world simulation. DEC-011 inserts Depth of Play after M4 acceptance and before M5 without renumbering the core milestones.

## DEC-009 — Four-part application versioning and branch governance

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Use vW.X.Y.Z: W full release, X major features, Y minor improvements, Z patches/hotfixes. The Atom maintainer tracks every branch, commit, merge, tag, and release. Work uses purpose-specific branches from verified main. Merge only after audit and green required CI; squash merge is the default.
- **Consequences:** Keep docs/BRANCH_REGISTER.md current. Development versions may be built and published without a stable tag. No stable release tag exists yet. The first stable release is v1.0.0.0 only after M6 acceptance.

## Updating this log

Add new decisions below the existing entries. Do not rewrite history to make a changed decision appear to have always been in force. When a decision changes, mark the earlier entry superseded and add a new entry explaining the change. Update docs/MASTER_PLAN.md and any affected acceptance criteria in the same scoped documentation change.

## DEC-010 — Functional-first UI and minimal custom CSS

- **Date:** 2026-12-27
- **Status:** Approved
- **Decision:** Vanilla MUI v9 components are the default interface system. Prefer built-in components, props, variants, slots, theme settings, and composition. Keep custom CSS to the minimum necessary. Component customization is permitted when required for a specific component's functionality, usability, or accessibility.
- **Priority:** Story, progression, functionality, stability, and playability take priority over artwork and visual polish.
- **M0 scope:** No character illustration, scenery, animation, or artwork production is required for M0. Initial screens exist to verify application functionality and stability.
- **Consequences:** Do not introduce a competing component framework or broad one-off CSS layer. Visual asset production must not block the first playable milestone.


## DEC-011 — Depth of Play milestone and SRD-derived progression layers

- **Date:** 2027-01-01
- **Status:** Approved
- **Context:** M4's deterministic NPC intelligence is substantially integrated, but Atom's equipment, skill mastery, production quality, techniques, loot, titles and hidden unlocks still lack the foundations needed for meaningful long-term depth. Expanding content before those foundations would create rework and one-off rules.
- **Decision — milestone order:** Complete M4 acceptance first. Then complete a separate **Depth of Play** milestone before M5 Content and World Expansion. Preserve the M0–M6 numbering; Depth of Play is an inserted milestone, not a renumbering.
- **Decision — implementation order:** Item instances → use-based skill mastery → production quality → techniques and Qi → loot/enemies/retreat → event log and titles → hidden quests/classes. M5 content must build on these foundations.
- **Decision — SRD authority:** SRD 5.2.1 remains the authoritative base for the rules it defines: ability modifiers, checks, proficiency/Expertise, Hit Points and Hit Dice, action economy, core weapon/armor behavior, conditions, rests and relevant combat resolution. Atom additions are separate, traceable layers, not silent replacements for those calculations.
- **Decision — martial paths:** Martial paths are Atom-original training packages, but their Hit Die and starting proficiency package must be derived and validated by the server from the selected path. The client must not choose arbitrary Hit Dice, skills, Expertise, saving-throw or weapon proficiencies independently of the path's approved definition.
- **Decision — use-based mastery:** Weapon, skill, gathering and profession mastery are separate progression records earned through eligible use. They do not replace character level, SRD proficiency bonus or Expertise. A mastery system must not award the same proficiency benefit twice; any additional numerical bonus requires an explicit rule, stacking limit, SRD traceability note and tests. Mastery may unlock technique tiers, recipes, tools or specialist actions without changing the underlying SRD rule.
- **Decision — item ratings:** Ratings and quality are Atom-specific data on persistent item instances, not changes to catalog templates or SRD base item rules. A rating may affect only versioned, explicitly defined instance properties such as quality, durability, value or a tested item-specific modifier. Base weapon damage dice, armor category/AC calculation and other SRD-derived values remain intact unless a separate, explicit Atom rule defines and tests an adaptation.
- **Decision — titles:** Titles are Atom-specific achievements derived from the durable event history. They do not automatically increase character level, ability scores, proficiency bonus, Hit Dice or Expertise. Their effects are explicit and bounded: for example, reputation, access, teaching, prices, faction reactions or unlock conditions. Title grants and effects are idempotent and traceable to the deeds that earned them.
- **Authority and audit:** The server derives path packages, mastery changes, item ratings, technique effects, event triggers and title rewards. Persist the provenance needed to explain each derived value. Apply all mechanical effects through validated commands and transaction-safe services.
- **Consequences:** Update docs/MASTER_PLAN.md, docs/DEPTH_OF_PLAY.md and docs/RULES_TRACEABILITY.md together when the system is implemented. Add rule-to-test mapping for every SRD-derived interaction and label every Atom-original or adapted effect explicitly. Preserve existing saves through versioned migrations.
