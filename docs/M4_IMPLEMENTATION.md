# M4 — Custom Intelligence Implementation

**Status:** In progress; M4 is not complete.  
**Milestone baseline:** main at `e1cfe7683a360f111c6682ee25b6834642339dab`.  
**Current slice:** M4.1 — deterministic utility-based NPC action planning.

## M4.1 — Utility-based fallback planning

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

## Remaining M4 work

1. Retrieve episodic memories by relevance, recency, source, and knowledge type while preserving NPC knowledge boundaries.
2. Add bounded multi-step goal planning where one-step utility selection cannot reliably reach a long-term target.
3. Expand scenario generation and held-out evaluation with baseline comparisons, behavior-diversity metrics, and regressions for unseen NPC profiles.
4. Re-evaluate whether any Atom-owned learned model is justified by measured gaps. A neural model is optional; deterministic intelligence remains the required baseline.

M4 acceptance is not met until improvements are demonstrated against M2/M3 behavior over held-out scenarios and seeds, authoritative state remains command-validated, and gameplay remains fully usable with optional learned models disabled.
