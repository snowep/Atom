# M1 — Character and Rules Engine

Branch: feat/m1-character-rules-engine  
Base: M0 merge commit fd3feb7086ab4da14963ed957102c978b154b725  
Status: In progress

## Milestone objective

Deliver a tested, authoritative rules foundation and persistent player-character record. The rules layer must remain independent of the React/MUI interface, use the approved SRD-derived procedures where selected, and preserve enough roll detail to explain historical outcomes.

## Implemented

- Character records with six adapted attributes, point-buy validation, proficiency selections, character creation, local SQLite persistence and save/load.
- Formal Atom-original martial-path training catalogue (Wanderer, Iron Guard, Shadow Disciple, Cloud Archer) with explicit Hit Die, starting skill/save/weapon proficiencies, and cited SRD advancement sources; the player can customize starting proficiencies after selecting a path.
- Dice-expression parsing without dynamic evaluation; d3 conversion; d4, d6, d8, d10, d12, d20 and percentile d100; injected cryptographic RNG; deterministic test/world RNG; individual die-face audit records.
- D20 ability checks, saving throws and attack rolls with proficiency, expertise, advantage/disadvantage and persisted result history.
- Ability modifiers, proficiency progression, XP thresholds, idempotent experience reward events and level-up health/Hit-Dice updates.
- Derived initiative, passive Perception, Armor Class, proficiency bonus, skill modifiers and saving-throw modifiers.
- Authoritative HP services: bounded damage and healing, Unconscious condition synchronization, Short Rest healing, Long Rest recovery and persisted health events.
- SRD 5.2.1 rest corrections: a character at 0 HP cannot begin a rest; Long Rest restores the full Hit-Dice pool; Short Rest applies the minimum healing to the total recovery amount.
- Weapon attacks with attack ability, proficiency, damage expressions, critical-hit dice handling and persistent combat history. A weapon must be owned and equipped in the main-hand slot before it can be used.
- Persistent conditions, timed expiration, actor-side roll modifiers, incapacitation, specified automatic-failure rules, and pure target-side/contextual helpers for Prone, fear, charm and target conditions.
- Persistent character inventory in SQLite with a catalog of starter weapons, armor, shields and stackable supplies; quantity validation; mutually exclusive equipment slots; add/equip/unequip/remove operations; equipped armor/shield AC recalculation.
- MUI v9 character and rules workspace with full skill/save modifier breakdowns, dice, combat, conditions, recovery, equipment, inventory and persisted history. No artwork, cloud or AI dependency.
- Initial SRD 5.2.1 source map in docs/RULES_TRACEABILITY.md linking implemented rules modules and test suites to official section/page references, and separating Atom-owned mechanics.

## Remaining M1 scope

The milestone is not complete. Continue against the approved M1 acceptance list in docs/MASTER_PLAN.md:

- Complete case-level SRD references in individual rule tests; the current traceability document maps modules and suites to sections but not every concrete example.
- Integrate target-side condition helpers with real target actors and encounter context when the M2/M3 world/actor model exists; do not trust client-supplied target condition state.
- Expand the equipment/weapon definitions with complete properties (for example, handedness, range and weapon tags) and keep attack selection aligned with equipped gear.
- Complete acceptance-level integration/browser coverage for training, progression, equipment and rule histories.
- Keep the world fully offline-capable. Do not introduce AI, cloud dependencies or art as an M1 prerequisite.

## Verification

Required on the final branch head:

- npm audit --audit-level=high
- npm run lint
- npm run typecheck
- npm run test:unit
- npm run test:integration
- npm run build
- npm run test:e2e
- Windows installer/launch/persistence regression test

Do not mark M1 complete until the whole acceptance list is implemented, CI passes, and the user has tested the updated local application.
