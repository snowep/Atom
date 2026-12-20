# Current Story Audit Baseline

This is a provisional audit of the six story graphs currently authored in `src/jianghu/engine.ts`. Ratings describe current player-facing implementation, not the potential of the premise.

## Summary

| Story | Scale | Provisional quality | Main weakness |
| --- | --- | --- | --- |
| The Missing Herbalist | Personal story | N2 | Rescue choices resolve too quickly; the boar, Lin's fear and the grandmother's aftermath are underdeveloped. |
| An Invitation to Azure Mountain | Faction story | N2 | Sect admission is a short test rather than a sustained relationship with the outer court. |
| The Moon Shrine Inscription | Encounter / mystery | N2 | Discovery is mostly informational; the inscription needs later reinterpretation and a stronger payoff. |
| The Toll at Riverbend | Faction / regional incident | N2 | The evidence and violence routes converge too quickly; the local official and ferry families lack character depth. |
| The Silent Vein | Regional mystery | N2 | Resource choices are meaningful mechanically but lack visible human and ecological aftermath scenes. |
| A Hermit's Promise | Personal cultivation story | N2 | The restraint theme is clear, but the hermit remains a lesson-delivery character rather than a person with a cost and past. |

No current story is honestly N4 or N5. The story graph validator can prove structural properties; it cannot prove emotional quality, dialogue distinction or cinematic payoff.

## Per-story audit

### The Missing Herbalist

**Keep:** A grounded opening, a personal rescue goal, a nonviolent treatment option and a retreat/retry path.

**Fix:** Give Lin a reason for entering the forest beyond generic recklessness. Establish the grandmother and Mei's relationship before the crisis. Make the boar's presence understandable through habitat or prior disturbance. Differentiate rescue, treatment and retreat in later NPC dialogue and local outcomes. Add an aftermath scene that reflects whether Lin is injured, frightened, grateful or resentful.

**N3 target:** A short personal story about responsibility and the difference between courage and proving oneself.

### An Invitation to Azure Mountain

**Keep:** Humility, adaptation and restraint are distinct approaches.

**Fix:** Give the gatekeeper, Instructor Han and outer disciple separate objectives. Add a rival student's perspective. Let the player's conduct influence whether they are invited to train, watched as a threat or remembered as a potential ally. Sect recognition should persist beyond one flag and be reflected by later interactions.

**N3 target:** A faction entry arc about discipline, status and the cost of belonging.

### The Moon Shrine Inscription

**Keep:** The player can pay for information or study the seal without paying.

**Fix:** Make the rubbing incomplete or biased. Give the player a reason to compare the inscription with another source. Let later discoveries change the meaning of the initial text. Abbess Lian should distinguish what she knows from what she suspects.

**N3 target:** A mystery whose early details become newly meaningful after later discoveries.

### The Toll at Riverbend

**Keep:** Paying, investigating and negotiating are different approaches; the route has trade and faction consequences.

**Fix:** Give the ferry crews named representatives and conflicting needs. Make the false ledger evidence verifiable. A fight should not automatically restore trust. Show how the choice changes the crossing, prices, patrols and local families after the quest ends.

**N3 target:** A regional incident about public safety, corruption and who pays for order.

### The Silent Vein

**Keep:** Stabilize, exploit and seal are meaningfully different world choices.

**Fix:** Introduce a miner or nearby household affected by the mine. Make the Qi vein's consequences visible over time. The stabilise/extract/seal choice should alter future resource access, NPC attitudes and local ecology, not only immediate numeric rewards.

**N3 target:** A regional moral conflict about livelihood, power and stewardship.

### A Hermit's Promise

**Keep:** The story's central lesson is restraint, and the player may leave rather than accept a trial.

**Fix:** Give the hermit a specific past failure that explains the teaching. Let the player observe the method in action before being asked to trust it. Differentiate a patient student from someone who challenges the hermit. The hermit's response should remember whether the player listened, bargained or left.

**N3 target:** A personal mentor story in which restraint is tested rather than merely explained.

## Dialogue audit findings

- The existing NPC catalogue contains identity, role, faction, home, personality and schedule data.
- The enriched registry adds motivations, fears, secrets, values, boundaries, voice and knowledge topics for all 15 runtime NPC IDs.
- The initial authored dialogue map gives each NPC distinct lines for supported topics.
- This is a starting set, not a complete dialogue tree. Topics, intents and relationship thresholds still need scene-specific authored coverage.
- The NPC's knowledge must remain bounded. A character should not react to a secret merely because the player discovered it elsewhere unless an authored information path lets that NPC learn it.

## Structural audit findings

The current story graph audit checks duplicate scene/choice IDs, dangling scene targets, unreachable scenes and missing terminal choices. The existing quest graph validator separately checks deeper quest-graph properties. Both are structural checks; neither replaces narrative review.

## Recommended order

1. Raise The Missing Herbalist to N3 as the first complete vertical slice.
2. Expand Shen Yue and Mu Qing dialogue because their legendary class chains depend on trust and knowledge.
3. Connect story outcomes to persistent NPC memory, faction standing and world events.
4. Raise Riverbend and Silent Vein to N3 with visible aftermath.
5. Only then author a new N4/N5 Jianghu Legend campaign.
