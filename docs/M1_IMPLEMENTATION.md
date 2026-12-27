# M1 — Character and Rules Engine

Branch: feat/m1-character-rules-engine  
Base: M0 merge commit fd3feb7086ab4da14963ed957102c978b154b725  
Status: In progress

## Milestone objective

Deliver a tested, authoritative rules foundation and persistent player-character record. The rules layer must remain independent of the React/MUI interface, use the approved SRD-derived procedures where selected, and preserve enough roll detail to explain historical outcomes.

## Implemented first slice

- Character records with six adapted attributes, ability modifiers, point-buy validation and proficiency selections.
- Character creation, list and load through local SQLite/Drizzle.
- Dice-expression parsing without dynamic evaluation, length/term/dice-count limits, signed terms and keep-high/keep-low.
- d3 by d6-based conversion; d4, d6, d8, d10, d12, d20, and percentile d100.
- Injected cryptographic RNG for authoritative player rolls and seeded RNG for replayable world/test streams.
- Full individual die-face records and persisted dice audit records.
- D20 ability checks, saving throws and attack rolls; advantage/disadvantage; proficiency and expertise.
- Ability-score modifiers, proficiency progression and SRD-style XP thresholds.
- Idempotent experience reward events.
- Armor Class calculation, critical damage dice handling and turn resource/Dash calculation.
- MUI v9 character, proficiency, rules-check, dice, weapon-combat and condition-management workspace with persistent histories; no artwork dependency.
- Persistent conditions with timed expiration, actor-side roll modifiers, incapacitation and automatic-failure handling for specified saves.

## Remaining M1 scope

The first slice is not the entire milestone. Continue against the approved M1 acceptance list in docs/MASTER_PLAN.md:

- Expand the rules catalogue with rule-traceable checks, saving throw definitions and martial-path training.
- Add complete character combat statistics and derived values, with the selected martial-path/Hit-Dice rule source explicit.
- Add damage application, current/max vitality (HP), healing and rest/recovery as authoritative domain services.
- Complete target-side and contextual condition effects (for example, effects on attacks made against an affected target and source-dependent frightened/charmed rules).
- Starter weapons are connected to attack ability, proficiency, damage expressions, critical hits and persistent combat event history.
- Add rule-history retrieval in the interface.
- Add integration and browser coverage for actual progression and rule-service workflows.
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
