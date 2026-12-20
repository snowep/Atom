# Deterministic Quest Conditions

Quest and campaign branches are selected by authored conditions against the current world projection. No AI writes or repairs story content at runtime.

## Supported conditions

- NPC alive/dead status.
- Resource node stock comparisons.
- Location discovery.
- Infrastructure intact/destroyed status.
- Market stock comparisons.
- Regional territory controller.
- Campaign/quest flags supplied by the quest save.
- Completion of another quest, supplied by the quest save's completed quest IDs.

Conditions can be combined with `all`, `any` and `not`.

## Three-valued evaluation

A condition evaluates to `true`, `false` or `unknown`.

Unknown is important: if the simulation has no record for an NPC or location, the quest engine must not assume that NPC is alive or that the location is undiscovered. This prevents missing data from accidentally selecting a story branch.

Compound rules use three-valued logic. A known false condition makes an `all` false; a known true condition makes an `any` true. Otherwise unresolved inputs remain unknown.

## Branch priority

Branches are evaluated in authored order. The first satisfied branch is selected only when no earlier branch is unresolved. If a higher-priority branch is unknown, resolution returns `waiting` rather than choosing a lower-priority route prematurely.

A fallback is selected only after all authored branches are known false. This lets designers provide a safe alternative without masking incomplete world state.

## Integration boundary

This module is a reusable deterministic rules engine. Existing campaign scenes are not yet converted to conditional branches and quest flags are supplied by the caller; save persistence and live story UI integration remain separate work.
