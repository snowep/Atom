# M1 — Character and Rules Engine

**Status:** In progress — M1.1 core foundation validated; M1.2 rules expansion ongoing  
**Branch:** feat/m1-character-rules-engine  
**Base:** main at fd3feb7086ab4da14963ed957102c978b154b725  
**Goal:** Build an authoritative, UI-independent rules and character foundation for all later gameplay systems.

## M1 implementation slices

### M1.1 — Dice engine and persistent character foundation (current)

- Implement a safe dice-expression parser. Never evaluate expression text as code.
- Support d4, d6, d8, d10, d12, d20, percentile d100 and d3 when a rule calls for it.
- Use Node's cryptographic unbiased random source in production; inject deterministic sources in tests.
- Preserve every physical die face, derived face, keep/drop decision, modifier, signed subtotal and total.
- Support keep-high/keep-low expressions and the two-d20 advantage/disadvantage procedures.
- Persist rule-engine version, expression, context, outcome and timestamp in SQLite.
- Implement the six adapted abilities: Physical Power, Agility, Vitality, Comprehension, Perception and Presence.
- Implement ability modifiers as pure domain functions.
- Create persistent character records with versioned payloads, initial level/experience, martial path and six ability scores.
- Expose local API endpoints and a minimal vanilla-MUI workspace to exercise the systems.

### M1.2 — SRD-derived core rules (in progress)

- Write traceable rule specifications with SRD 5.2.1 section references and Atom adaptation notes.
- Implemented: adapted ability-to-skill mapping, SRD levels 1–20 Proficiency Bonus, non-stacking proficiency/Expertise, persistent ability-check/saving-throw/attack records, character-derived training, natural 20/1 attack outcomes, and pure unarmored/light/medium/heavy Armor Class calculation.
- Next: add equipment data and derived defenses to character saves, then implement action economy, damage/healing and combat state.
- Implement conditions, rests, recovery and resources where defined by the selected SRD rule.
- Narrative output may report calculated results but must never alter them.

### M1.3 — Character creation and progression

- Character creation choices, attributes, skills, training and proficiency.
- Equipment, derived defenses, health and resources.
- Original Wuxia/Murim martial paths and techniques with explicit prerequisites and costs.
- Character advancement and progression records.
- Persistent save/load and backward-compatible character schema migrations.

## Domain constraints

- Game/rules code must not import Next.js, React, MUI or Drizzle.
- UI calls local API routes; server services validate requests and enforce rules.
- Production dice use an unbiased cryptographic source. Unit tests inject deterministic sources.
- d100 uses two percentile d10 digits; tens and units are preserved in the audit record. 00 is 100.
- d3 uses one d6: 1–2 => 1, 3–4 => 2, 5–6 => 3.
- Advantage/disadvantage is specifically a two-d20 keep-high/keep-low procedure.
- Only rules that call for a die may roll a die. Do not replace fixed values or other dice with d20.
- SRD-derived content follows SRD 5.2.1 CC-BY-4.0 attribution requirements. Atom-specific lore, martial paths and world content remain original.
- MUI v9 is mandatory. Prefer vanilla MUI components, props, slots, theme and sx; keep custom CSS minimal.
- No artwork pipeline, AI GM, hosted model, external inference or visual redesign is part of M1.

## M1.1 acceptance

- Every supported die is tested for valid bounds.
- d100 tests include 00 => 100 and a non-zero example such as 47.
- d3 tests verify the d6 mapping.
- The parser rejects malformed expressions, unsupported dice, excessive terms/counts and executable text.
- Keep/drop and advantage/disadvantage preserve every die result and selected outcome.
- Production randomness uses node:crypto, not Math.random.
- Roll records persist in SQLite and can be loaded by ID.
- Character creation validates names and ability ranges; all six attributes and modifiers are tested.
- Character records can be listed and loaded after application restart.
- The workspace uses standard MUI v9 components.
- CI passes lint, strict typecheck, unit/integration tests, browser E2E and production build.

## Deferred within M1

Full SRD rule coverage, skill checks, combat actions, conditions, equipment, martial path build options and cultivation remain subsequent M1 slices. They must have rule-specific tests; UI placeholders do not count as completion.


### M1.2 rule reference

The implementation references the SRD 5.2.1 D20 Test procedure, ability modifier table, Proficiency Bonus table and proficiency non-stacking rule. Atom maps Strength/Dexterity/Constitution/Intelligence/Wisdom/Charisma to Physical Power/Agility/Vitality/Comprehension/Perception/Presence, respectively. Skill-to-ability mapping is data-driven and can be overridden by an applicable rule.


## M1.2 rules accuracy notes

- SRD 5.2.1 character progression ends at level 20; the D20 proficiency helper rejects levels outside 1–20.
- A natural 20 on an attack roll is an automatic hit and critical hit; a natural 1 is an automatic miss. Automatic outcomes apply to attack rolls, not ability checks or saving throws.
- Armor Class base formulas are 10 + Agility when unarmored; light armor adds the full Agility modifier; medium armor caps positive Agility at +2 while retaining negative modifiers; heavy armor does not add Agility. Armor catalogue base AC and shield values will come from M1 equipment data.
- External D20 API callers cannot submit arbitrary circumstantial modifiers. The internal rules service retains the capability for later validated effects.
