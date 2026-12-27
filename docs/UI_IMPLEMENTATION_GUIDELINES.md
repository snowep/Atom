# Atom UI Implementation Guidelines

**Status:** Approved  
**Applies to:** M0–M6  
**UI standard:** MUI v9

## Default to vanilla MUI

Build screens primarily by composing standard Material UI components. Prefer components that already provide the required interaction, semantics, responsive behavior and accessibility.

Common building blocks include:

- Layout: Container, Box, Stack, Grid and Divider.
- Content: Typography, Paper, Card, List, ListItem and Table.
- Navigation: AppBar, Toolbar, Drawer, Tabs and Breadcrumbs.
- Inputs: Button, TextField, Select, MenuItem, Checkbox, RadioGroup and Slider.
- Feedback: Alert, Snackbar, Dialog, Tooltip, CircularProgress and Skeleton.

Use components that match the actual workflow. Do not add a custom component merely to restyle a standard MUI component.

## Minimum custom CSS

Use this preference order:

1. Standard MUI component props and variants.
2. MUI theme tokens and component theme overrides.
3. Component slots and supported APIs.
4. The MUI sx prop for small, local layout adjustments.
5. A minimal CSS rule only when the previous options cannot reasonably meet a functional requirement.

Do not introduce Tailwind, another component framework or a parallel styling system. Do not create a large custom CSS design system for M0.

Global CSS should remain limited to requirements that cannot be handled by MUI. Use CssBaseline for baseline normalization.

## Component customization

The team may configure or compose MUI components when needed. Preserve their accessibility, focus behavior, keyboard interaction, responsive behavior and semantics.

Before building a bespoke control, verify whether MUI already provides the required component or a supported composition.

## Gameplay-first interface priorities

Prioritize:

1. Story clarity and readable text.
2. Player decisions and interaction feedback.
3. Character progression and rules visibility.
4. Inventory, quests, crafting, combat and world-state usability.
5. Stability, accessibility and responsive behavior.
6. Visual refinements that directly improve comprehension or usability.

Character illustrations, scenery, complex animation, decorative backgrounds, custom visual effects and an artwork pipeline are not M0 priorities.

## Code review requirements

Reject or simplify changes that add substantial custom CSS where MUI provides a supported solution, replace standard MUI components without functional reason, add competing styling frameworks, prioritize artwork over gameplay, or compromise accessibility and stable rendering.

MUI v9 must not be downgraded.
