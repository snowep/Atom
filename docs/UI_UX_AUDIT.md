# UI/UX audit — v0.1.5 baseline

Audit target: `main` at `3aff92d8856d1062a296578dbe30b2e77c53ccaa`.

## Existing strengths

- Next.js App Router, React 19, TypeScript and MUI v9 are already established.
- The game has a persistent desktop Drawer and a temporary mobile Drawer; the character sheet and Tools & account area were simplified in v0.1.5.
- Core destinations exist for world, map, stories, quests, Chronicle, character and Codex.
- Existing E2E tests cover map travel, character studio persistence and a mobile navigation path.
- The interface already has keyboard focus styling and reduced-motion handling.

## Findings to address

1. **Utility actions are consolidated but still need refinement.** Account, cloud save, campaign and version controls now live in the compact Tools & account area rather than competing with world actions in the main header. Continue auditing discoverability and mobile reachability.
2. **Theme ownership is split.** Theme tokens live in the MUI provider and are repeated in global CSS. Move toward one token source and semantic component overrides.
3. **Visual hierarchy varies by view.** World exploration, character, quest and combat surfaces need consistent page headers, section rhythm, primary actions and secondary details.
4. **Image availability can affect composition.** Every screen needs a complete no-image state; missing art must not create empty space or broken-image affordances.
5. **Accessibility coverage is improving.** The v0.1.5 axe baseline scans character creation, world dashboard and character sheet on desktop, plus mobile navigation and the mobile character sheet, for WCAG 2.2 AA-related violations. Manual keyboard, focus, zoom, contrast, reduced-motion and viewport-overflow checks remain required.
6. **The map is a functional schematic, not an asset-dependent scene.** Keep its route logic and add stronger labels, legend clarity and responsive control sizing.
7. **Some views use dense, repeated bordered panels.** Reduce redundant containers and surface treatments while retaining clear grouping.

## Completed v0.1.5 work\n\n- PR #150 simplified the character sheet and moved secondary character detail out of the World dashboard.\n- PR #159 separated database outages from missing or corrupt saves, preventing silent character resets.\n- PR #169 added desktop and mobile axe scans and fixed progress-indicator names and navigation list semantics.\n\n## Execution order

- v0.1.5: theme tokens, typography, surfaces, focus and motion foundation; establish no-asset acceptance tests and desktop/mobile WCAG 2.2 AA axe scans.
- v0.1.6: simplify global navigation and declutter header utilities; standardize page layouts.
- v0.1.7: improve story, dialogue and quest reading/decision flow.
- v0.1.8: redesign combat, dice, inventory and progression surfaces around actionable state.
- v0.1.9: add clear shared-world, party, account, reconnect and error states.
- v0.1.10: run complete desktop/mobile/accessibility/performance regression and close visual inconsistencies.

## Guardrails

- Preserve game behavior, save schema, routes and user-facing navigation labels unless a dedicated migration is reviewed.
- Do not introduce another component library.
- Do not add packages without a verified need.
- Keep artwork paused; no screen may depend on future art.
- Use MUI v9 APIs and current Next.js App Router integration.
