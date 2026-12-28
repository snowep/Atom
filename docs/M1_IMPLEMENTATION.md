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
- Weapon attacks with attack ability, proficiency, damage expressions, critical-hit dice handling and persistent combat history. A weapon must be owned and equipped in the main-hand slot before it can be used. The weapon catalogue defines handedness, property tags, normal/long range, thrown range, versatile grip damage and range-based disadvantage; two-handed attacks cannot be made while a shield occupies the off-hand.
- Persistent conditions, timed expiration, actor-side roll modifiers, incapacitation, specified automatic-failure rules, and pure target-side/contextual helpers for Prone, fear, charm and target conditions.
- Persistent character inventory in SQLite with a catalog of starter weapons, armor, shields and stackable supplies; quantity validation; mutually exclusive equipment slots; add/equip/unequip/remove operations; equipped armor/shield AC recalculation.
- MUI v9 character and rules workspace with full skill/save modifier breakdowns, dice, combat, conditions, recovery, equipment, inventory and persisted history. No artwork, cloud or AI dependency.
- SRD 5.2.1 module map and case-level test traceability in docs/RULES_TRACEABILITY.md, linking concrete examples and boundary cases to official section/page references while separating Atom-owned mechanics.
- Acceptance coverage across unit, SQLite integration and Playwright browser tests for martial-path training, XP progression, equipment constraints, character save/load, and persisted rules/combat histories.

## Remaining M1 scope

The remaining M1 completion gates are:

- Merge only after the final M1 CI gate is green, then verify the main-branch build and Windows installer artifact.
- Confirm the installed v0.2.0.0 build can discover the validated main-branch installer through the notification and have the user install/test it locally.

### Explicitly deferred to M2/M3

Target-side condition helpers remain pure domain functions until the authoritative server-side actor and encounter model exists. Integrate them with that model in M2/M3; do not accept client-supplied target condition state. This dependency is intentionally deferred and is not a reason to fabricate a target actor model inside M1.

M1 must remain offline-capable and must not introduce an AI, cloud or artwork dependency. The updater checks GitHub metadata only; gameplay remains local, and the player must manually download and run the validated installer.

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
