# Dungeon Master campaign vertical slice

Release target: **0.1.20**

## Product scope

Atom's World view acts as a deterministic Dungeon Master for one authored wuxia campaign:

- Campaign: **The Missing Herbalist**
- Objective: **Rescue Lin Zhaoyu and bring him home**
- Boss: **The Iron-Tusk Boar King**

This is a deliberately narrow playable slice. The existing character creator, stats, equipment, cultivation, D20 rules, map, NPC schedules, relationship state, Chronicle, save system and market services remain available.

## Experience flow

1. **Arrival.** The DM addresses the player in second person, introduces their origin and martial path, describes the place they arrive at, and frames the opening situation.
2. **Orient.** The player sees the current location, connected routes, a map preview and the NPCs physically present at the current world-time phase. Concealed names and occupations remain concealed.
3. **Investigate.** The player can speak to Lin Yueqin, ask where the apprentice went, or search independently. Her authored answer records the route in the campaign stage, her NPC memories and the Chronicle.
4. **Track.** The player follows connected map routes and resolves authored Survival/Athletics checks. Existing D20 advantage/disadvantage rules remain owned by the game engine.
5. **Rescue attempt.** At the Ruined Moon Shrine, the player can treat Lin's ankle or draw the beast away with a skill check. These choices prepare the encounter; they do not complete the rescue.
6. **Boss.** The Iron-Tusk Boar King begins a normal initiative-based D20 encounter. The player uses the existing attack, technique, guard, dodge, movement, item and death-save actions. Its intent is narrated before its threat resolves.
7. **Return.** Victory records the boss flag, the rescue flag, Lin's relationship change, Lin's rescue memory and a Chronicle entry. The map remains authoritative: the player must follow connected routes back to Willowbank to finish the objective.

## State coherence

`buildDungeonMasterScene(save)` is a read model over the canonical persisted `Save`:
- location and region from `save.place` and `places`
- day/time from the world clock
- current authored scene from `save.progress.herbalist`
- present NPCs from `npcsAtLocation(save)`
- hidden identity state from `npcIdentityKnown(save,...)`
- objective progress from campaign flags/stage/completion
- memories from `save.journal`
- current combat narrative from `save.combat`

No second narrative database is maintained. The map, roster, objective, conversation and narrative are projections of the same save.

## Language parser contract

`parseDungeonMasterCommand(save, text)` is a deterministic intent router, not a generative model. It maps known phrasing to existing engine actions and current-stage story choice IDs. It can identify an NPC only if that NPC is present and available. It validates route adjacency before producing travel intents. During the active campaign, questions about the missing Lin are directed to his present grandmother.

The parser returns one of:
- a concrete typed intent
- an explicit ambiguous-NPC result
- an explicit unavailable-NPC result
- an unmatched result with examples of supported actions

It does not change the save, invent NPC dialogue, bypass skill checks, or infer successful outcomes. After parsing, the UI dispatches the intent through the same engine and conversation functions used by the existing controls.

## Wuxia adaptation of basic D&D

The basic tabletop structure remains recognizable:
- character attributes and derived health/stamina/Qi remain visible
- authored story checks use D20 skill rolls and DCs
- initiative determines who acts first
- attacks and martial techniques use D20 attack rolls and weapon damage
- guard and dodge affect the enemy response
- movement and opportunity attacks retain their existing tactical rules
- conditions resolve through saving throws
- NPC conversations use authored intent/outcome tables, relationship values and persistent memories

Setting terms and presentation translate the martial identity into Jianghu, Qi, meridians, sects, cultivation, techniques and reputation. These terms do not bypass the underlying D20 action/check structure.

## Non-goals for this slice

- no AI Dungeon Master or external generative API
- no generic quest generator or multiple active story campaigns
- no additional boss roster
- no image-generation dependency
- no save reset or schema migration

## Verification

Unit tests cover the parser, DM read model, campaign dialogue memory, rescue gating and boss victory. Browser E2E covers the narrated arrival, natural-language route/dialogue flow, map travel, stats, boss combat, NPC visibility, market services, responsive navigation and hydration.
