# M4 — Custom Intelligence Implementation

**Status:** In progress; M4 is not complete.  
**Current main:** `61f04841cf32fa1786667cde4b677c54fed7e7fc` (v0.5.3.1 development build; published).
**Latest integrated M4 gameplay slice:** M4.5 at `4187c5d198885a7bcd46af6a8fe2887f746c16b5`; PRs #35–#39 are integrated.  
**Current slice:** Final M4 acceptance review against explicit M2/M3 and M4.1 baselines.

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

## M4.2 — NPC-scoped episodic memory retrieval (merged PR #36)

Dialogue context now loads a bounded set of memories assigned to the NPC being addressed, not the global world-memory table. Retrieval ranks query-relevant memories by lexical topic overlap, recency, and knowledge type; direct observations rank ahead of rumors when relevance is otherwise equal. Future-clock and empty memories are excluded, returned text is bounded, and CJK tokens are supported. Open-ended world questions can fall back to the NPC's most recent memory that is already known to them.

The dialogue engine uses the selected memory only for authored world/news and gathering responses. It qualifies direct observations and rumors differently. No NPC can read another NPC's private memory rows through this context path. The authoritative game state remains unchanged; memory only informs authored dialogue selection/text. No migration or runtime dependency is added.

Unit tests cover relevance, recency, knowledge-source weighting, bounds, future-memory exclusion, and CJK matching. An integration test writes a memory to Shen Rui only and verifies Li Xue cannot repeat it while Shen Rui can. PR #36 CI run #52755340944 passed quality/security, database, production build, Playwright, Windows installer lifecycle, and the Required M0 gate. Post-merge run #52756037915 also passed every required job on main commit `94ec3070c69cd83b8b90c9acca832fd3a19efc7d`.

## M4.3 — Bounded multi-step NPC goal planning (merged PR #37)

Unscheduled NPCs can now derive a deterministic shortest route to their persistent goal location using breadth-first search. Routes are capped at four travel actions, neighbour order is sorted for deterministic tie-breaking, and disconnected or over-horizon targets do not produce a route plan.

The planner returns an explicit action sequence: one travel action for each intermediate hop, followed by the goal action at the destination (or an arrival step for travel goals). Utility scoring gives reachable goal routes a destination-directed travel bonus, but severe fatigue can still interrupt the route for recovery. Authored daily schedules remain higher priority than generated plans.

The route is recomputed from the NPC's current location and the current location graph every simulated hour. No route is persisted, so movement, graph changes, disconnected targets, and schedule overrides cannot leave a stale plan behind. The first hop is passed to the existing transaction-backed action executor, which still validates adjacency and performs the actual state mutation. Goal progress advances only when the corresponding goal action occurs at its target location; travel goals complete on arrival and clear their target.

Unit tests cover deterministic shortest paths, disconnected and over-horizon goals, schedule priority, route-step recomputation, recovery overrides, and the terminal goal action. An integration test advances the real world simulation through two intermediate travel steps and verifies the NPC performs the goal action upon arrival. No database migration, runtime dependency, external inference, or model-controlled state mutation is introduced.

PR #37 merged as `57f8f029dbecb58922c83e76d4459471100dbd7e`. The subsequent M4.4 and M4.5 pull requests passed the full cross-browser and Windows installer gates; the resulting main commit `4187c5d198885a7bcd46af6a8fe2887f746c16b5` passed post-merge CI run #52884034187.

## M4.4 — Held-out planner evaluation and baseline comparison (merged PR #38)

A new held-out evaluation suite adds eight NPC behavior profiles not used by the original M4.1 matrix and varies fatigue across sixteen deterministic seeds per profile (128 decisions). It checks deterministic repeatability, action feasibility, and minimum behavior diversity. A route benchmark compares the M4.1 adjacent-destination reachability rule with M4.3 bounded routing on a four-hop destination, and verifies that disconnected or over-horizon targets remain unreachable.

The evaluation is test-only and adds no runtime dependency, persistence change, or model inference. PR #38 merged as `dccc4d9de260b998af4d121e00134c8a09e10d83`; its full CI run #52882578821 passed the Required M0 gate, unit/database checks, standalone build, cross-browser Playwright suite, and Windows installer lifecycle.

## M4.5 — Consequential NPC needs, markets, and world signals (merged PR #39)

The living-world economy slice connects hunger, profession activity, local market inventory, and persistent world signals:

- NPCs select meals when food is available, consume carried rations first, or buy from a local market. Food availability accounts for both stock and the NPC's ability to afford the purchase, so an unaffordable stall does not trigger repeated failed meal actions.
- Food is seeded at all four current locations, with an idempotent backfill for existing local saves.
- Profession work produces only the matching local goods for herbalists, innkeepers, blacksmiths, fishers, and farmers. The production function supports five profession profiles, but the current seeded roster contains only Li Xue (herbalist), Chen Wei (city guard), Shen Rui (Iron Crane disciple), and Old Du (innkeeper). As a result, only Li Xue and Old Du currently match seeded goods-producing professions; no seeded blacksmith, fisher or farmer replenishes iron ingots, river fish or farmer goods. This is a live supplier-population gap, not a failure of the profession-matching function.
- Market stock, supply, and demand change through production and purchases, not elapsed time alone. The six-hour tick recalculates price and records low-stock signals without manufacturing inventory.
- Resource, food, market, and weather changes create persistent location-scoped events with quiet-period suppression.
- Rumor propagation gives at most two additional sociable NPCs the information in a propagation pass when the witness reaches their location. The receiving NPCs retain separate rumor memories.
- Faction treasury and influence change through member work and training rather than passive calendar-time accrual.

Integration coverage includes carried meals, affordable market purchases, unaffordable but stocked markets, food-shortage signals, profession-specific production, market backfill, time-only stock stability, and local rumor propagation. The implementation remains deterministic and does not introduce external inference or model-controlled authoritative state.

Remaining gaps include live blacksmith/fisher/farmer suppliers, profession input costs and complete crafting chains, inter-settlement merchant/caravan logistics, household stockpiles, transaction-derived faction budgets, perishable food, seasonal yields, event-triggered quest consequences, and a larger NPC population. The seeded supplier gap is an immediate fix tracked in `docs/DEPTH_OF_PLAY.md`; the broader supply-chain simulation remains subsequent work. PR #39 merged as `4187c5d198885a7bcd46af6a8fe2887f746c16b5`. PR CI run #52883421523 and post-merge main CI run #52884034187 passed all required checks. This slice does not complete M4 or the living-world simulation.

## Remaining M4 work and acceptance gate

1. Review the held-out M4.4 evaluation against M2/M3 and M4.1 behavior baselines. Report metrics, observed improvements, regressions and scenario limitations; add scenarios where the 128-decision evaluation leaves a material question unanswered.
2. Confirm the route benchmark, behavior-diversity checks and repeatability checks represent useful world behavior, not only valid planner output.
3. Reconfirm that every selected action is feasible and executed through transaction-backed world commands, and that NPC knowledge/memory boundaries still hold across dialogue and rumor propagation.
4. Decide from measured gaps whether any Atom-owned learned model is justified. A neural model is optional; deterministic intelligence remains the required baseline.

M4 acceptance is not met until held-out improvements are evidenced against M2/M3 and M4.1 baselines across varied profiles and seeds, behavior quality/diversity and determinism are reviewed, authoritative state remains command-validated, and gameplay remains fully usable with optional learned models disabled. Completing M4 is a gate before starting the separate Depth of Play milestone.


## Current review handoff — 2027-01-01

The latest reviewed baseline is main `61f04841cf32fa1786667cde4b677c54fed7e7fc`, application v0.5.3.1. Main CI run #52951981203 passed quality/security/database, standalone production build, Chromium/Firefox/WebKit, Windows installer lifecycle, unsigned public installer publication and the Required M0 gate. The public manifest names source commit `61f04841cf32fa1786667cde4b677c54fed7e7fc`.

The current code-reading audit closes several older findings: hunger-aware eating, profession-specific output mapping and multi-hop routes are implemented; rest/travel/gather/equipment changes are blocked during combat; quest items can be removed and recrafted. Current unresolved work is separated into M4 acceptance and the immediate/deeper Depth of Play backlog in `docs/DEPTH_OF_PLAY.md`. Do not mark M4 accepted solely because PRs #35–#39 merged.
