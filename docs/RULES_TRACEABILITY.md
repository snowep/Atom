# Rules Traceability — SRD 5.2.1

Status: SRD foundation and Atom adaptation traceability; Depth of Play layer is design-approved and implementation-pending  
Rules baseline: System Reference Document 5.2.1 (SRD 5.2.1)  
Official source: https://www.dndbeyond.com/srd  
English PDF: https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf

This document identifies the published SRD section used as the mechanical reference for each Atom rules module and its corresponding tests. It does not mean that every Atom feature is part of the SRD. Atom-specific data models, persistence, presentation, and Wuxia adaptation are identified separately.

## Rule-to-test map

| Atom module / behavior | SRD section | SRD pages | Test coverage |
|---|---|---:|---|
| Ability scores and modifiers | Playing the Game — The Six Abilities; Ability Modifiers | 5–6 | tests/unit/character.test.ts; tests/unit/derived-stats.test.ts |
| Ability checks, saving throws, attack rolls, advantage/disadvantage, proficiency | Playing the Game — D20 Tests and Proficiency | 6–8 | tests/unit/d20-rules.test.ts; tests/unit/derived-stats.test.ts |
| Skill-to-ability mapping and skill/save proficiency | Playing the Game — Ability Checks, Proficiency; Character Creation | 6–8, 19–22 | tests/unit/derived-stats.test.ts; tests/unit/character.test.ts |
| Turn/action economy | Playing the Game — Actions, Bonus Actions, Reactions; Combat — Order of Combat | 9–10, 13 | tests/unit/action-economy.test.ts |
| Attack resolution and weapon attacks | Playing the Game — Attack Rolls; Combat — Making an Attack, Ranged Attacks, Melee Attacks | 7, 14–15 | tests/unit/d20-rules.test.ts; tests/integration/database.test.ts |
| Weapon damage and critical hits | Damage and Healing — Damage Rolls, Critical Hits; Rules Glossary — Critical Hit | 16; glossary | tests/unit/damage-roll.test.ts; tests/integration/database.test.ts |
| Hit Points, damage, healing, unconsciousness | Damage and Healing — Hit Points, Damage Rolls, Healing, Dropping to 0 Hit Points | 16–18 | tests/unit/character-health.test.ts; tests/integration/rest-rules.test.ts |
| Character Hit Dice and advancement | Character Creation — Hit Points and Hit Dice; Character Advancement — XP thresholds and proficiency bonus | 20–23 | tests/unit/character-health.test.ts; tests/unit/character-progression.test.ts; tests/integration/rest-rules.test.ts |
| Atom martial-path training packages | Atom original training catalogue; SRD 5.2.1 is referenced only for Hit Die/Hit Points and shared character advancement | SRD pages 20–23 for the referenced mechanics | tests/unit/character.test.ts; tests/e2e/characters.spec.ts |
| Conditions | Rules Glossary — Condition and individual condition entries | 176 onward (condition entries begin at 178) | tests/unit/conditions.test.ts; tests/integration/database.test.ts |
| Armor Class and armor calculations | Playing the Game — Armor Class; Character Creation; Equipment — Armor | 6, 19–22, 92 | tests/unit/armor-class.test.ts; tests/unit/derived-stats.test.ts; tests/integration/inventory.test.ts |
| Weapon definitions and properties | Equipment — Weapons and Properties | 89–91 | tests/integration/inventory.test.ts; tests/e2e/characters.spec.ts |
| Inventory and adventuring gear | Equipment — Adventuring Gear | 94–100 | tests/integration/inventory.test.ts; tests/e2e/characters.spec.ts |

| Initiative order and turn-based encounter attack/damage resolution | Playing the Game — D20 Tests and Initiative; Combat — Order of Combat, Making an Attack; Damage and Healing — Critical Hits | 7, 13–16 | tests/integration/encounters.test.ts; tests/e2e/player-world.spec.ts |\n\nThe SRD contents list the cited headings and their starting pages. Use the relevant section, not this summary, when deciding the correct behavior for an individual rule.

## Atom-specific implementation, not SRD requirements

The following decisions are Atom architecture or original-game design. They must not be described as requirements of SRD 5.2.1:

- The safe dice-expression parser, injected RNG interfaces, seeded test RNG, roll audit payloads, and SQLite persistence design.
- The d3 adapter where a specific Atom rule calls for a three-way roll.
- The adapted attribute names (Physical Power, Agility, Vitality, Comprehension, Perception, Presence).
- The Wuxia/Murim martial-path names, training catalogue, proficiency choices, and their eventual progression tables.
- Atom's item IDs, starter equipment list, herb bundles, travel rations, and inventory storage schema.
- Atom's persistent condition-event model, actor-turn expiry representation, and history UI. An individual condition effect is SRD-derived only when its actual behavior matches its cited entry.
- The local-first game architecture, combat/event persistence, reward idempotency, and UI behavior.

Where Atom changes an SRD rule, annotate the implementation and tests as an explicit adaptation. Do not silently label a changed rule “SRD compliant.” The martial-path catalogue is Atom-original: its names, descriptions, skills, saving throws, and weapon training are not SRD classes. Its Hit Die options and shared XP/proficiency progression cite SRD 5.2.1 Character Creation and Character Advancement. The catalogue does not currently grant class features or class-specific level-up features.

## Traceability convention for future rules## Depth of Play progression layers above SRD 5.2.1

This section records the approved design boundary for the Depth of Play milestone. These layers are **Atom-original and not yet implemented** at the v0.5.3.1 baseline. They must not be represented as SRD rules.

| Atom layer | Relationship to SRD foundation | Required traceability |
|---|---|---|
| Martial-path package | Atom-original training package; server derives the Hit Die and starting proficiencies from the selected path definition. Shared Hit Die/HP and proficiency progression still follow the cited SRD sections. | Path-to-package table, server validation tests, and SRD references only for underlying Hit Die/HP/proficiency rules. |
| Use-based mastery | Separate Atom progression for weapon families, skills, gathering and professions. It does not replace character level, proficiency bonus or Expertise and must not double-count them. | Explicit mastery progression rules, eligibility/anti-farming tests, and a stacking specification for any mechanical benefit. |
| Item-instance rating | Atom-specific properties on owned item instances. Catalog templates retain their base SRD-derived weapon/armor properties; rating/quality effects are versioned and explicitly applied. | Base catalog item vs instance override table; tests for base damage/AC preservation and each allowed quality modifier. |
| Production quality | Atom-specific crafting outcome based on mastery, materials, tools, recipe, technique, conditions and DiceEngine output. | Rule provenance for each input and roll, persisted craft result, deterministic unit/integration tests. |
| Techniques and Qi | Atom-original martial actions layered over the shared SRD-derived action economy and validated combat resolution. | Per-technique cost/action/effect rule, SRD action-economy references where used, and combat tests. |
| Titles | Atom achievements based on persistent deeds. Titles do not silently change ability scores, character level, Hit Dice, proficiency bonus or Expertise. | Trigger event, bounded title effect, stacking limits, idempotent award test. |
| Hidden quests/classes | Atom-original unlocks triggered by server-verified behavior, affinity, discovery and world state. | Trigger conditions, valid state transitions, persistence, positive and negative tests. |

### Non-negotiable layering rules

1. Preserve SRD base calculations for ability modifiers, D20 checks, proficiency/Expertise, Hit Dice/HP, action economy, core weapon/armor rules, conditions and rests wherever Atom claims to use those rules.
2. Keep mastery as an independently persisted progression track. Any additional numerical benefit must have an explicit design, bounded stacking, and evidence that it does not duplicate an SRD proficiency or Expertise benefit.
3. Keep item ratings on item instances, not global catalog templates. An instance can have its own durability, quality, maker, provenance and allowed modifiers without mutating every item of the same type.
4. Keep title effects attached to earned title records and explicit world/economy/social systems; no hidden blanket additions to SRD checks.
5. The server derives and applies all these values through validated commands. Client-supplied item ratings, mastery, titles, unlock flags or derived statistics are never authoritative.



When adding a rule module or a materially new rule behavior:

1. Add its official SRD section and page (or an explicit “Atom original” / “Atom adaptation” label) to this file.
2. Add a unit test covering the concrete rule example and boundary behavior.
3. For a persisted rule, add an integration test covering the state transition and event record.
4. For a player-facing feature, add or update a Playwright acceptance assertion.
5. Keep the engine rule in the domain/service layer. UI input and presentation must not become the authoritative rules implementation.

## Licensing and product attribution

SRD 5.2.1 is released under Creative Commons Attribution 4.0 International (CC-BY-4.0). Before a public or commercial build, include the exact attribution statement specified under “Legal Information” on page 1 of the official SRD in Atom's credits/legal notices, preserving the required wording. Do not replace it with this document's paraphrase. Keep Atom's original setting, characters, names, art, and lore distinct from SRD-derived rules text.


## Case-level test traceability

The following test cases are the concrete executable examples behind the module map above. Atom-specific test setup (adapted attribute names, deterministic RNG, persistence, and training packages) is not claimed as SRD text.

| Test case | Rule source / page | Executable test |
|---|---|---|
| Ability modifiers use floor((score − 10) / 2), including odd and low scores | Playing the Game — Ability Modifiers, pp. 5–6 | tests/unit/character.test.ts; tests/unit/derived-stats.test.ts |
| Skill checks use their mapped ability; proficiency applies once; Expertise doubles proficiency | Playing the Game — Ability Checks; Proficiency, pp. 6–8 | tests/unit/d20-rules.test.ts |
| Proficiency bonus changes at the published level bands | Character Advancement — Proficiency Bonus, pp. 22–23 | tests/unit/d20-rules.test.ts; tests/unit/character-progression.test.ts |
| Advantage and disadvantage roll two d20s and keep the higher/lower result | Playing the Game — D20 Tests, pp. 6–7 | tests/unit/dice-engine.test.ts; tests/unit/d20-rules.test.ts |
| Attack natural 20 is a critical hit; natural 1 is a miss | Combat — Making an Attack, pp. 14–15 | tests/unit/d20-rules.test.ts |
| Critical damage doubles damage dice while flat modifiers apply once | Damage and Healing — Critical Hits, p. 16; Rules Glossary — Critical Hit | tests/unit/damage-roll.test.ts |
| Weapon properties, normal/long range, thrown range, versatile damage and two-handed grip | Equipment — Weapons and Properties, pp. 89–91 | tests/unit/weapon-properties.test.ts |
| Armor category and shield bonus determine Armor Class; equipment slot replacement recalculates AC | Playing the Game — Armor Class, p. 6; Equipment — Armor, p. 92 | tests/unit/armor-class.test.ts; tests/integration/inventory.test.ts |
| Damage is bounded by current HP; healing is capped at maximum HP; 0 HP synchronizes Unconscious | Damage and Healing — Hit Points, Damage Rolls, Healing, Dropping to 0 Hit Points, pp. 16–18 | tests/unit/character-health.test.ts; tests/integration/database.test.ts |
| Short Rest Hit-Dice healing and Long Rest Hit-Dice recovery | Character Creation — Hit Points and Hit Dice, pp. 20–21; Rules Glossary — Long Rest | tests/integration/rest-rules.test.ts |
| XP thresholds, level cap, idempotent reward events and level-up HP/Hit Dice | Character Advancement — Experience Points and Proficiency Bonus, pp. 22–23 | tests/unit/character-progression.test.ts; tests/integration/database.test.ts |
| Character training packages and path selection | Atom original; only Hit Die/HP and shared XP/proficiency progression use SRD references | tests/unit/character.test.ts; tests/e2e/characters.spec.ts |
| Persistent rules and combat histories survive character reload | Atom persistence behavior; underlying checks/attacks use the cited rules above | tests/integration/database.test.ts; tests/e2e/characters.spec.ts |

Target-side condition helpers are intentionally not connected to a client-supplied target record. The authoritative target actor and encounter model is scheduled for M2/M3; this integration remains deferred until that server-side model exists.
