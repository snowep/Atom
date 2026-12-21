# D&D System Reference Document 5.2.1 compatibility

## Rules source and attribution

Atom uses the Dungeons & Dragons System Reference Document 5.2.1 (SRD 5.2.1) as the reference for its tabletop-style core resolution rules. SRD 5.2.1 is based on the 2024 revision of fifth edition and is published under Creative Commons Attribution 4.0 International (CC BY 4.0).

Required attribution:

> This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

This attribution is for SRD-derived rules material only. Atom's setting, Jianghu terminology, narrative, characters, factions, techniques, items and original mechanics remain original content. Atom is not an official Dungeons & Dragons product and is not endorsed by Wizards of the Coast.

## Core rules mapping

| SRD concept | Atom implementation | Current status |
|---|---|---|
| Six ability modifiers | D&D ability names map to Atom's Strength, Agility, Constitution, Spirit, Perception and Charisma values. The existing Atom score baseline is adapted to the tabletop 10-point baseline. | Implemented adapter |
| Ability modifier formula | floor((score - 10) / 2) for scores 1–30. | Implemented |
| Proficiency bonus | Level-based progression from +2 at levels 1–4 through +6 at levels 17–20. | Implemented |
| D20 tests | Ability checks, saving throws and attack rolls use a d20, applicable modifiers and a target DC or AC. | Implemented foundation |
| Advantage / disadvantage | Roll two d20s and keep the higher / lower result; normal mode rolls one. Callers must cancel opposing sources before selecting the mode. | Implemented foundation |
| Ability check natural rolls | A natural 20 or natural 1 is not an automatic success or failure; compare the total with the DC. | Corrected in v0.1.5 |
| Attack natural rolls | A natural 20 hits and is a critical hit; a natural 1 misses. | Implemented |
| Critical hit damage | SRD critical hits roll all attack damage dice twice, then add applicable modifiers once. | Not yet integrated into Atom's custom combat damage model |
| Armor Class | Standard base AC is 10 + Dexterity modifier, with applicable armor and feature adjustments. | Requires unified equipment/combat integration |
| Initiative and turn resources | Initiative ordering and action/bonus-action/reaction/movement budgets have foundations. | Requires full combat lifecycle integration |

## Important implementation boundary

Atom is a wuxia RPG, not a reskinned D&D campaign. The SRD is the mechanical reference for shared tabletop conventions. Jianghu cultivation, qi, martial paths, professions, sects, factions, NPC lifecycles and authored world simulation remain original systems.

Do not copy non-SRD D&D settings, characters, trademarks, artwork, or proprietary rulebook text. Do not imply official affiliation. Any SRD-derived text reproduced in the game must retain the attribution above and comply with CC BY 4.0.

## Verification requirements

- Ability checks and saving throws compare the final total with the DC; natural 20/1 do not override the total.
- Attack rolls treat natural 20 as a critical hit and natural 1 as a miss.
- Advantage and disadvantage each use exactly two dice; opposing sources cancel to normal mode.
- Proficiency is applied only when the character has the relevant proficiency and never stacks more than once.
- Critical damage doubles dice, not flat modifiers.
- Combat state, dice seed and results remain deterministic and persist across save/reload.
- Any intentional Jianghu-specific deviation is documented as an original game rule, not described as SRD behavior.