# Atom — Depth of Play Assessment and Milestone

**Assessment baseline:** main commit `61f04841cf32fa1786667cde4b677c54fed7e7fc`
**Application build:** v0.5.3.1 (development channel; public installer published and verified)
**Assessment date:** 2027-01-01
**Method:** code-reading review and design estimates, not a runtime test report or automated metric.

This document replaces earlier stale assessments where they conflict with the corrections below. It records the current known baseline and defines the approved Depth of Play milestone that sits **after M4 acceptance and before M5**.

## 1. Corrections to older findings

The following findings are closed or were inaccurate at the v0.5.3.1 baseline:

| Area | Corrected status |
|---|---|
| NPC hunger | Fixed. NPCs eat carried food first or buy food locally when stock and affordability permit. |
| NPC work output | Fixed at the production-function level. A profession-specific output map exists; a separate roster/supply gap remains below. |
| Travel/rest during combat | Not an exploit. The server rejects travel, rest, gathering and equipment changes during combat. |
| Quest item lock | Not a permanent lock. The Remove action lets the player discard the quest item and craft it again. |
| NPC travel planning | Fixed. Deterministic goal routes support up to four travel hops, with hourly replanning and authoritative action execution. |

Do not reopen these as unresolved bugs unless a new reproduction demonstrates a regression.

## 2. Code-reading score snapshot

These are the supplied reviewer's qualitative scores for the current code, on a 1–10 scale. They are judgment calls, not test results, telemetry or measured player outcomes.

| Area | Function | Score | Review note |
|---|---|---:|---|
| Character | Point buy and name validation | 8 | Enforced by the server. |
| Character | Training choices | 3 | Hit Die, proficiencies and Expertise can be chosen too freely instead of being derived from the martial path. |
| Character | XP and leveling | 4 | Few rewards per level. |
| Items | Inventory and equip | 5 | Transactional, but no per-item instances; Remove has no confirmation. |
| Items | Crafting (12 recipes) | 3 | No skill, quality or failure system. |
| Items | Gathering | 3 | No skill or tool requirements. |
| Items | Buy and sell | 5 | Safe transactions, but many items have no buyer. |
| Quests | Accept, progress, reward, expiry | 5 | Rewards are instant; no player hand-in step. |
| Dialogue | Free text and memory | 6 | NPC-private memories work well. |
| Dialogue | Dialogue buttons | 3 | The "Thank Li Xue" fallback bug remains. |
| Dialogue | Affinity and trust | 3 | Daily cap works, but affinity unlocks little. |
| Combat | Initiative, attack, turns | 5 | Sound foundation, but minimal encounter depth. |
| Combat | Weapons | 3 | Enemy encounters do not yet use two-handed/versatile damage or thrown-spears well. |
| Combat | Conditions (14) | 3 | Enemy attacks do not currently inflict status effects. |
| Combat | Rest and defeat | 4 | Long rest is cheap; defeat has a light penalty. |
| World | NPC planner and needs | 7 | Deterministic needs, goals and bounded routes. |
| World | Market simulation | 5 | Some essential goods have no recurring NPC restock. |
| World | Factions, weather, rumors | 5 | Events are persistent, but many consequences remain background flavor. |
| Platform | Save export and request protection | 7 | Export is present; same-origin and request checks protect local actions. |

**Overall Satisfy-like systemic-depth estimate: approximately 20%.** This is a subjective design comparison, not a measured completion percentage.

| Satisfy-inspired pillar | Estimate | Main reason for remaining gap |
|---|---:|---|
| NPCs with their own lives | 40% | Planner and memory exist, but the simulated population and consequences are small. |
| Economy | 30% | Transactions and prices exist, but active producers, input chains and inter-settlement supply are limited. |
| Quests | 20% | Lifecycle exists, but hand-ins and persistent world consequences are shallow. |
| Combat and skills | 15% | Core turn resolution exists, but techniques, enemy status tactics, loot and retreat are limited. |
| Exploration, factions, progression and risk | 15% | Factions/events exist, but discoveries and long-term consequences are sparse. |
| Items and professions | 10% | Catalog and recipes exist, but no item instances, mastery or production quality. |
| Classes, titles and hidden content | 5% | Martial paths are training packages; title effects and behavior-gated content are not implemented. |

Keep these values as a historical estimate unless a future audit explicitly revises them. Do not treat them as CI acceptance thresholds.

## 3. Immediate fixes before expanding content

The following issues should be corrected before the larger Depth of Play systems are built.

| Order | Fix | Required completion evidence |
|---:|---|---|
| 1 | Derive Hit Die and starting proficiencies from the selected martial path on the server. Reject client attempts to submit arbitrary Hit Die, skill, Expertise, save or weapon proficiency packages. | Unit and integration tests prove each path gets its configured package and tampered client fields are ignored or rejected. |
| 2 | Fix the dialogue-button fallback. The current fallback can display "Thank Li Xue" when an NPC has no available quest buttons; the fallback must be NPC-appropriate and must resolve to a valid authored action. | Tests cover Li Xue after all her quest options disappear and every non-quest NPC fallback. |
| 3 | Add server-authoritative retreat from combat. | Encounter integration and browser tests cover costs, success/failure, consequences, valid retreat conditions, and persistence. |
| 4 | Fix recurring local-market supply. Add active blacksmith and fisher NPCs or a clearly modeled alternative supplier; ensure iron ingots, weapons/armor inputs, river fish and other essential goods can replenish through persistent world activity. | A multi-day seeded-world simulation proves inventory can recover from depletion without arbitrary time-only restocking. |
| 5 | Give medicinal salves a real use and define legitimate buyers for currently unsellable goods. | Salve use changes authoritative health/conditions and consumes one item transactionally; every sellable catalog class has a valid buyer or is explicitly marked non-sellable with an explanation. |
| 6 | Correct the chain-mail quest text and make economy idempotency compare transaction type as well as character and request payload when an action ID is reused. | Catalog text matches recipe quantity/output. Reusing one action ID across buy/sell/craft cannot replay or bypass a different transaction. |

Additional interaction polish: confirm destructive inventory Remove actions before applying them, while keeping the server transaction authoritative. This confirmation is UX protection, not a substitute for transaction validation.

### Verified supply-chain gap

The production function defines outputs for herbalists, innkeepers, blacksmiths, fishers and farmers. The current seeded roster contains Li Xue (herbalist), Chen Wei (city guard), Shen Rui (Iron Crane disciple), and Old Du (innkeeper). It has no seeded blacksmith, fisher or farmer. In normal seeded play, Li Xue and Old Du are therefore the only seeded profession workers matching a goods-producing profile. Iron ingots and river fish do not receive work-based replenishment from a live smith or fisher; weapons and armor inherit the iron-input bottleneck.

This is not a regression of the earlier profession-matching fix. The output mapping is profession-specific; the missing piece is a populated, persistent supplier workforce and connected inputs.

## 4. Depth of Play milestone — ordered implementation

Complete this milestone only after M4 passes its acceptance review. The ordering is intentional: later content should use these foundations instead of requiring a rewrite.

| Step | System | Required result |
|---:|---|---|
| 1 | Item instances | Two swords from the same catalog definition can have different rating, stats, durability, maker and provenance. Unique equipment is instance-based; stackable materials have explicit stack semantics. |
| 2 | Use-based skill mastery | Combat, gathering and each craft/profession progress independently through eligible use, with anti-farming rules and persistent mastery records. |
| 3 | Production quality | Materials, skill mastery, tools, recipe, technique, conditions and a defined roll produce explainable quality/failure outcomes. All inputs and rolls are saved. |
| 4 | Techniques and Qi | Each martial path has active techniques with prerequisites, mastery gates, Qi costs, action costs, cooldown/recovery and testable effects. |
| 5 | Loot and enemies | Drop tables, elite/boss variants, enemy weapon-property behavior, enemy status attacks and server-authoritative retreat create real encounter risk and rewards. |
| 6 | Event log and titles | Deeds are recorded durably; titles are earned from verifiable events and grant bounded, explicit effects such as access, teaching, trade or reputation. |
| 7 | Hidden quests and classes | Behavior, affinity, discovery and world-state combinations unlock original hidden quests and martial paths/classes through server-authoritative triggers. |

### Cross-system acceptance

- Item-instance identity survives save/load, trade, equip, craft, loot and migration.
- Existing v0.5.3.1 stack-based saves migrate without item loss, currency changes or duplicated equipment.
- Mastery progress is earned only for eligible actions; repeated no-risk calls cannot farm it.
- Mastery does not duplicate SRD proficiency/Expertise; all new mechanical bonuses have explicit stacking rules.
- Craft results retain a provenance record of materials, tools, skill, technique, environment, roll and quality.
- Qi and technique costs are charged atomically with the validated action.
- Enemy weapon and condition behaviors are covered by deterministic combat tests.
- Loot, titles and hidden unlocks are idempotent across repeated requests and save reloads.
- All current browser engines, database tests and Windows installer lifecycle gates pass on the final branch head.

## 5. Work after Depth of Play

M5 remains the Content and World Expansion milestone. Its content work should add regions, sects, factions, storylines, professions, recipes, materials, equipment, enemies, creatures, encounters, exploration, secrets and dynamic events **using** the Depth of Play systems.

The following systemic-economy work is tracked with M5/world simulation rather than being hidden inside item-instance foundations: complete profession input chains, merchant caravans between settlements, household stockpiles, perishable food, seasonal yields, faction budgets derived from transactions, event-triggered quest/faction consequences and a larger NPC population. The new local blacksmith/fisher supply restoration is an immediate fix and should not wait for M5.

M6 remains release acceptance: security, performance, full regression, save/migration, clean-machine install/uninstall, backup/restore, accessibility, licensing and release packaging.

## 6. Rules foundation

The SRD/progression layering rules are approved in [DEC-011](./DECISIONS.md#dec-011--depth-of-play-milestone-and-srd-derived-progression-layers). The short rule is: SRD mechanics remain the authoritative base; mastery, item ratings and titles are separate Atom layers with explicit effects, provenance, stacking limits and tests. See [RULES_TRACEABILITY.md](./RULES_TRACEABILITY.md).
