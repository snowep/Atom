# Narrative Excellence & Living Jianghu

Issue: #109\n\nCurrent story-by-story ratings and upgrade targets are recorded in [STORY_AUDIT_BASELINE.md](./STORY_AUDIT_BASELINE.md). Use [NARRATIVE_QA_CHECKLIST.md](./NARRATIVE_QA_CHECKLIST.md) for new or revised campaigns.

This document defines the approved narrative architecture. It is an authored, deterministic system. It does not introduce an AI Game Master, generated runtime dialogue, or an action quota.

## Product rule

Quests provide direction; they do not define the limits of player freedom. Players may ignore a quest and spend time reading, observing, collecting, interacting with wildlife, hunting, fishing, practising, meditating, following an NPC or camping when the environment and character state permit it.

## Narrative scale

Story scale and narrative quality are separate dimensions.

| Scale | Meaning |
| --- | --- |
| Encounter | A brief local event, rumour or discovery |
| Personal story | Relationships, family, revenge, loyalty and betrayal |
| Faction story | Sect politics, alliances, rivalries and succession |
| Regional saga | Regional crises, ancient inheritances and wars |
| Jianghu legend | World-changing history and legendary figures |

## Narrative quality levels

| Level | Standard |
| --- | --- |
| N1 Functional | Clear premise, objective and resolution |
| N2 Engaging | Distinct characters and meaningful choices |
| N3 Memorable | Emotional stakes and persistent consequences |
| N4 Epic | Interconnected plot, foreshadowing, revelation and cinematic set pieces |
| N5 Masterpiece | Exceptional cohesion, emotional payoff, thematic depth and lasting reinterpretation |

N5 is rare. Story length, reward value and enemy difficulty do not determine narrative quality.

## Cinematic story acceptance

Major stories should be evaluated against:
1. Emotional investment before major loss or sacrifice.
2. Foreshadowing with a fair, retrospectively coherent payoff.
3. Understandable competing motivations and moral ambiguity.
4. Escalation from personal stakes to wider consequences where appropriate.
5. Consequences that persist beyond the final scene.
6. Distinctive set pieces with clear staging and pacing.
7. Atmosphere supported by location, weather, sound and visual direction.
8. An aftermath that acknowledges what the player changed.

A small story may deliberately use only a subset. Do not inflate ordinary encounters into sagas.

## Canonical NPC profile

Every named NPC must have one stable ID and one canonical profile containing:
- Canonical name, public identity and background.
- Motivation, fear, values and boundaries.
- Voice and conversational habits.
- Secrets and knowledge boundaries.
- Relationships, faction, home and schedule.
- Story appearances, prerequisites and possible life outcomes.
- Continuity notes for identity aliases, disguises and historical names.

The runtime NPC catalogue remains the authority for IDs, faction, home, personality and schedules. `npcNarrativeRegistry` enriches those identities. Do not create a second runtime NPC identity to represent a title, alias or disguise unless the narrative explicitly establishes a separate person.

The initial registry marks the Qiao forgemaster identity for continuity review; do not merge it with Old Qiao until story evidence confirms they are the same person.

## Contextual dialogue

Dialogue is authored by topic and intent. Resolution may consider:
- Player relationship and NPC trust.
- Faction alignment and public reputation.
- Facts and discoveries the player actually knows.
- NPC knowledge boundaries.
- Current location, time, schedule, condition and world state.
- Prior interactions and authored memories.

A successful social check cannot grant knowledge the NPC does not possess. Deception requires an authored supporting fact or an explicit lie pattern. Intimidation can close doors, create fear or trigger retaliation; it is not a universal persuasion shortcut.

## Free Jianghu activities

Initial deterministic activity contract:
- Read: manual, poem, travelogue or local inscription.
- Observe: inspect surroundings and possibly discover a clue.
- Pick up: collect only resources available at the current location.
- Play with animal: interact with approachable local wildlife.
- Hunt: use perception, agility, stamina and local wildlife difficulty.
- Fish: only at authored waterside locations.
- Practise: spend stamina to improve a supported skill.
- Meditate: spend time to recover Qi and cultivate comprehension.
- Camp: advance the game clock and recover basic resources.
- Follow NPC: only when the NPC's authored schedule places them at the player's location.

Activities are not quest-gated. They must be constrained by place, time, stamina, equipment, skill, wildlife temperament and available resources. No arbitrary daily action cap is permitted. Failed actions must not partially mutate the save.

The first implementation stores hunting/fishing tallies in the existing generic progress map. Dedicated itemized food, hide, bone, fishing equipment and cooking systems remain follow-up work; do not present those tallies as a full survival inventory.

## NPC autonomy contract

NPC autonomy must be a deterministic simulation over authored goals and schedules. Each action needs:
- Preconditions and eligible time/location.
- A stable ordering and deterministic tie-break.
- A bounded state transition.
- A world event with provenance.
- A safe fallback if a target, quest giver or location is unavailable.

Do not simulate every NPC every frame. Advance relevant NPCs on explicit world ticks and persist the resulting events. NPC autonomy is not accepted until save/restart replay produces the same state.

## Story and continuity QA

For each campaign, validate:
- Unique story, scene, choice and NPC IDs.
- Reachable entry and ending scenes.
- Valid choice edges and authored fallback branches.
- Prerequisites that can actually be satisfied.
- NPC availability, death and absence fallbacks.
- Consequences that match the selected choice.
- Knowledge propagation: characters only react to facts they could have learned.
- Cross-story references and persistent flags.
- No quest requirement for ordinary free activities.
- A player may refuse or abandon a quest without corrupting unrelated progression.

## Delivery status

| Layer | Current status |
| --- | --- |
| Canonical runtime NPC IDs | Existing foundation |
| Enriched NPC profile registry | Initial implementation |
| Contextual dialogue resolver | Initial deterministic implementation; authored coverage incomplete |\n| Story graph structural audit | Initial validator covers duplicate IDs, dangling edges, reachability and terminal choices |
| Free activity domain | Initial deterministic implementation; UI and dedicated inventory integration incomplete |
| Campaign action/API exposure | Implemented at campaign action parser/runner; server route and shared-campaign acceptance pending |
| NPC autonomous goals | Future integration |
| Cross-campaign knowledge continuity | Future integration |
| Local player-facing activity controls | Initial controls exposed in the location action panel; full interaction design and E2E acceptance pending |\n| Cinematic scene presentation | Future integration |
| N1-N5 authoring and review rubric | Defined; existing stories not yet fully graded |

## Non-goals

- No AI Game Master.
- No runtime LLM dialogue or generated quest text.
- No action-per-day limit.
- No arbitrary player action that bypasses server-side validation.
- No promise that every object can be picked up or every animal can be tamed.
- No permanent consequence without a deterministic, testable state transition.
