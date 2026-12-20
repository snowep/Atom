# Jianghu Player Content Codex

This catalog is the authored source of truth for player-facing identity and world knowledge. It is deterministic data: no AI-generated unlocks, NPC dialogue, quest branches or random profession grants are required.

## Content categories

- **Classes** describe a character's martial or specialist combat identity. Class rarity controls global availability; class mastery is a separate earned progression track.
- **Professions** describe non-combat work such as herbalism, medicine, forging, trade, scholarship and formation craft. A character can pursue multiple professions without changing their combat class; profession rarity and mastery are tracked independently.
- **Sects** define formal schools, doctrine, entry rules, ranks and signature arts.
- **Factions** define broader political allegiance, reputation tracks, rank ladders and deterministic rank thresholds. A sect and a faction are intentionally separate affiliations.
- **Cultivation realms** define the long-form power ladder from Third-Tier Warrior to Heavenly Transcendent. Each realm has authored stages and a breakthrough condition.
- **NPC Codex** records named characters, roles, affiliations, disposition, secrets, quest hooks and appearance schedules.
- **Herb Codex** records rarity, habitats, seasons, appearance, properties, uses, cautions and lore. Ecology simulation controls actual growth and stock separately.
- **Secret quest chains** define named givers, stage prerequisites, objectives and hidden class rewards.
- **World background art** declares WebP asset destinations and intended use. These paths are asset slots, not claims that the artwork already exists.

## Hidden progression examples

### Heavenly Doctor — The Last Pulse
The chain begins through a diagnosis discrepancy. The player must find Shen Yue, earn her trust, identify and obtain a Nine-Leaf Soul Lotus without damaging its habitat, restore a dying martial artist's meridians, and refuse the imperial seal. The reward is the Heavenly Doctor class; the matching Heavenly Physician profession has its own occupation unlock.

### Sword Saint — The Sword Without a Name
The chain begins by returning a broken sword instead of selling it. The player must find Mu Qing at Nameless Sword Ridge, complete a restraint-based trial, reach Martial Saint, resolve duels without killing, and sheath the sword at dawn. The reward is the Sword Saint class.

The class resolver requires every authored condition. Missing trust, flags, completed quests, skill levels, realm data or herb knowledge never count as satisfied.

## Cultivation ladder

1. Third-Tier Warrior
2. Second-Tier Warrior
3. First-Tier Warrior
4. Peak Mortal
5. Houtian — Acquired Realm
6. Xiantian — Innate Realm
7. Grandmaster
8. Great Grandmaster
9. Martial Ancestor
10. Martial Sovereign
11. Martial Saint
12. Martial Emperor
13. Martial God
14. Heavenly Transcendent

The first four ranks have three stages each; advanced realms have nine stages each. This is an authored progression ladder. Actual cultivation costs, breakthrough checks and player-save migration are separate gameplay integration work.

## Dice presentation

The scouting D20 check now displays an animated roll result with the raw die, modifier, total, difficulty and success/failure. It honors reduced-motion preferences and announces the result to assistive technology. The underlying roll remains deterministic from the character save seed.

## Integration boundary

This change adds the catalog, requirement evaluator, test coverage, art manifest and scouting dice presentation. The save model is now version 15 and persists selected class, one or more professions and their progress, sect membership/rank, faction allegiance and reputation, cultivation realm/stage, and discovered herb knowledge. Version 14 and earlier saves receive safe defaults during restore. Character creation offers starting class, profession and faction choices; Azure Mountain membership is available only to a former sect disciple who explicitly selects it. Character Studio displays the persisted identity. Secret quest activation and reward granting still need to be wired into live quest progression.
