# Atom UI Design Direction

## Confirmed direction

**Hybrid visual direction with balanced information density.**

- Exploration and discovery use cinematic, artwork-led composition.
- Character, inventory, quest, Chronicle, map, and combat interfaces prioritize functional clarity.
- Important status, resources, actions, and context remain visible without crowding the screen.
- The visual system uses charcoal surfaces, muted-gold emphasis, readable neutral typography, and restrained motion.
- MUI v9 remains the component foundation.
- Character and scenery artwork use static WebP, PNG, or JPEG image slots. Do not reintroduce SVG character or scenery illustration systems.

## Surface hierarchy

| Surface | Purpose | Treatment |
|---|---|---|
| Background | Frame the experience | Deep charcoal |
| Standard surface | Group related controls and information | Dark raised surface, 12px radius |
| Dialog / overlay | Focus a task | Elevated charcoal surface, 16px radius |
| Featured scene | Establish place and mood | Large static-image slot, restrained text overlay |
| Interactive control | Make actions obvious | 8px radius, clear hover/focus/disabled states |

## Density rules

- **World and location discovery:** larger artwork and fewer competing controls.
- **Character and equipment:** balanced two-column layouts where space allows; stack on mobile.
- **Quest and Chronicle:** compact metadata, clear hierarchy, readable progress and timestamps.
- **Combat:** keep turn, health, status, action availability, and combat log easy to scan.
- **Dialogs:** one clear task per dialog, explicit primary and secondary actions.
- **Mobile:** preserve primary actions, avoid horizontal page overflow, and keep touch targets usable.

## Interaction and accessibility

- Every interactive control must have an accessible name.
- Provide visible keyboard focus.
- Use consistent loading, disabled, success, and error states.
- Respect reduced-motion preferences.
- Avoid hover-only information and actions.
- Maintain WCAG AA text contrast for normal text and clear focus contrast.

## Implementation constraints

- Use MUI v9 components and theme overrides for shared UI behavior.
- Use the installed MUI icon set for consistent navigation and action iconography; keep icons decorative when the control already has a text label.
- Keep Server Components by default; isolate interactive client behavior.
- Do not add a second component framework.
- Do not invent placeholder SVG artwork. Use the existing static image slots until supplied artwork is available.
- Preserve gameplay rules, save compatibility, routes, and existing navigation labels during visual refinement.

## Regression checks

The UI suite should cover primary navigation, mobile drawer open/route/close behavior, hydration mismatch warnings, visible button names, core interactions, viewport overflow at 320/768/1024/1440px, runtime errors, and consistent shared-surface styling across gameplay views.
