# M4 — Custom Intelligence Implementation

**Status:** In progress; M4 is not complete.  
**Milestone baseline:** main at `f3ac89653af99f5adfee864caeb7aee0164e0a91`.  
**Current slice:** M4.2 — NPC-scoped episodic memory retrieval.

## M4.1 — Utility-based fallback planning (merged PR #35)

The M2 scheduler and daily schedules remain intact. An NPC follows an authored schedule entry at its scheduled hour. At unscheduled hours, the planner now ranks feasible actions using explicit utility scores rather than selecting only the current goal or a single fatigue/hunger fallback.

The planner considers:

- fatigue and Qi recovery pressure;
- wealth needs, diligence, and profession practice;
- ambition, martial mastery gaps, and available Qi;
- local resource availability;
- nearby NPCs and sociability;
- connected routes and whether the goal destination is adjacent;
- alignment with the NPC's persistent goal.

Actions that cannot currently be performed are excluded from the unscheduled candidate set. A goal bonus encourages long-term intent without overriding severe recovery needs or local feasibility. Equal scores use a deterministic world-seed/NPC/hour tie-break, so a saved world remains reproducible.

The planner only chooses among existing validated simulation actions. The existing transaction-backed `runNpcAction` remains responsible for resource consumption, travel validation, relationship updates, market changes, and world-event recording. The planner cannot write game state, invent action types, grant rewards, or bypass server rules.

## Baseline and evaluation

- Daily schedule precedence is covered explicitly and remains unchanged.
- The existing M2 schedule/fallback unit tests remain as a comparison baseline.
- New planner tests cover feasibility filtering, persistent-goal alignment, severe-need overrides, personality-driven behavior, goal-location arrival, and deterministic tie-breaking.
- A held-out evaluation matrix exercises five behavior profiles across twelve independent test seeds (60 planning decisions), varying fatigue while checking expected behavior and repeatability.
- The change adds no database migration and no runtime dependency.
- No external model, hosted inference, pretrained weights, or AI-controlled authoritative state is introduced.

## M4.2 — NPC-scoped episodic memory retrieval

Dialogue context now loads a bounded set of memories assigned to the NPC being addressed, not the global world-memory table. Retrieval ranks query-relevant memories by lexical topic overlap, recency, and knowledge type; direct observations rank ahead of rumors when relevance is otherwise equal. Future-clock and empty memories are excluded, returned text is bounded, and CJK tokens are supported. Open-ended world questions can fall back to the NPC's most recent memory that is already known to them.

The dialogue engine uses the selected memory only for authored world/news and gathering responses. It qualifies direct observations and rumors differently. No NPC can read another NPC's private memory rows through this context path. The authoritative game state remains unchanged; memory only informs authored dialogue selection/text. No migration or runtime dependency is added.

Unit tests cover relevance, recency, knowledge-source weighting, bounds, future-memory exclusion, and CJK matching. An integration test writes a memory to Shen Rui only and verifies Li Xue cannot repeat it while Shen Rui can. Validation is pending the PR CI run.

## Remaining M4 work

1. Add bounded multi-step goal planning where one-step utility selection cannot reliably reach a long-term target.
2. Expand scenario generation and held-out evaluation with baseline comparisons, behavior-diversity metrics, and regressions for unseen NPC profiles.
3. Re-evaluate whether any Atom-owned learned model is justified by measured gaps. A neural model is optional; deterministic intelligence remains the required baseline.

M4 acceptance is not met until improvements are demonstrated against M2/M3 behavior over held-out scenarios and seeds, authoritative state remains command-validated, and gameplay remains fully usable with optional learned models disabled.

M4 acceptance is not met until improvements are demonstrated against M2/M3 behavior over held-out scenarios and seeds, authoritative state remains command-validated, and gameplay remains fully usable with optional learned models disabled.
