# Atom UI design system

## Product direction

Atom is a text-forward wuxia / murim RPG. The interface must remain complete and visually intentional when every optional character or scenery image is unavailable.

**Design read:** an illustrated-RPG information architecture expressed through an asset-independent, editorial interface. Exploration should feel atmospheric; gameplay controls should feel precise and predictable.

## Foundation

- Next.js App Router + React + TypeScript.
- MUI v9 is the only component system.
- Use MUI theme tokens, components, slots and `sx`; do not add a second component framework.
- Material Design 3 principles inform hierarchy, state, accessibility, navigation and responsive behavior. MUI is the implementation layer; do not add `@material/web` beside it.
- No artwork, remote image, or decorative asset may be required to understand or operate a screen.
- Use the installed MUI icon set consistently. Icons supplement labels; they do not replace accessible names.
- Prefer CSS texture, restrained gradients, typographic hierarchy, spacing and semantic color over placeholder illustration.

### Material guidance boundary

- MUI v9 remains the only React component implementation. The official [Material UI documentation](https://mui.com/material-ui/) currently identifies Material UI as adopting Material Design 2; do not describe its components as native Material 3 components.
- Use [Google's Material 3 Expressive research](https://design.google/library/expressive-material-design-google-research/) as design guidance only: color, shape, size, motion and containment should clarify hierarchy, group related information and emphasize the next useful action.
- Apply those principles through MUI theme tokens and MUI components. Do not add `@material/web`, Compose components or another React component library.

## Visual language: ink and bronze

| Token | Value | Use |
|---|---|---|
| Background | `#0D100E` | Main canvas |
| Surface | `#151A16` | Panels and navigation |
| Raised surface | `#1B241E` | Menus and focused panels |
| Hover surface | `#263129` | Hover and selected context |
| Primary text | `#EEEADE` | Primary content |
| Secondary text | `#ADB2A6` | Supporting information |
| Primary accent | `#C4A06A` | Main actions and focus |
| Accent highlight | `#E5C58F` | Hover and selected emphasis |
| Secondary accent | `#91A28F` | Quiet contextual state |

The interface uses warm ivory display typography, neutral sans-serif body text, tabular numerals for game values, low-contrast borders, and restrained depth. Red and green remain semantic status colors, not decorative accents.

## Information architecture

- Persistent left navigation on desktop; temporary MUI Drawer on mobile.
- Keep the current character and location context visible without repeating every stat in every view.
- Primary destinations: World, Map, Stories, Quests, Chronicle, Character, Codex.
- Put account, cloud save, multiplayer and updater actions in a compact utility area rather than giving every action equal visual weight.
- Every view has one clear heading, one primary task, and progressive disclosure for secondary controls.
- Avoid decorative cards, duplicate status labels, dead-end dialogs and unexplained buttons.

## Layout and responsive behavior

- Use a consistent spacing scale and content width.
- Desktop: navigation + main content + contextual detail only when the task benefits from it.
- Tablet: collapse secondary panels before reducing readable content width.
- Mobile: stack content, use a temporary Drawer, keep primary actions reachable, and prevent horizontal page overflow.
- Test at 320, 390, 768, 1024 and 1440 CSS pixels.
- Respect safe areas and browser zoom; do not lock the viewport or disable pinch zoom.

## Interaction and accessibility

- Target WCAG 2.2 AA.
- Every control has a visible or programmatic name and a keyboard path.
- Visible focus is mandatory; never communicate state by color alone.
- Touch targets should be at least 44 by 44 CSS pixels where practical.
- Dialogs are reserved for consequential, focused tasks; use inline expansion or side panels for ordinary detail.
- Provide loading, empty, disabled, success and recoverable error states.
- Respect `prefers-reduced-motion`.
- Avoid hover-only actions and preserve focus when content changes.
- Use semantic landmarks, a skip link, logical heading order and descriptive document metadata.

## No-asset quality bar

A screen passes without images when:
1. The page hierarchy remains clear.
2. Every available action remains discoverable.
3. Location, character, quest and combat context can be understood from text and data.
4. Empty image slots do not leave broken-image icons or blank holes.
5. Contrast, focus, keyboard and responsive behavior remain intact.

## Release work

- v0.1.5: establish design tokens, responsive shell audit, automated WCAG 2.2 AA baseline and remove visual dependence on missing assets.
- v0.1.6: navigation and page hierarchy, world/map/quest/character layouts.
- v0.1.7: campaign and story reading experience.
- v0.1.8: combat, dice, inventory and progression interaction patterns.
- v0.1.9: shared-world, party, presence and account states.
- v0.1.10: complete visual consistency, responsive/accessibility regression and performance acceptance.

## Regression checklist

- Navigation works by mouse, keyboard and touch.
- Mobile Drawer opens, navigates and closes correctly.
- No hydration warnings or runtime errors.
- No unnamed icon-only controls.
- No horizontal overflow at supported widths.
- Core gameplay remains usable with images disabled or unavailable.
- Contrast, visible focus, reduced motion and zoom behavior are checked.
- MUI v9 remains the only component system.

## UI/UX overhaul reference

The current component-by-component overhaul specification and MUI v9 JSX examples are maintained in [UI_OVERHAUL_SPEC.md](./UI_OVERHAUL_SPEC.md). It records the treatment for the AppBar, navigation, page headers, surfaces, buttons, inputs, chips, alerts, progress, NPC conversations, stories, quests, map destinations, character/progression, Chronicle, dice/combat and campaign utilities.

The AppBar and the ink-and-bronze visual identity are retained. Shared tokens are owned by `src/app/providers.tsx`; avoid reintroducing per-screen palette values, one-off radii or competing icon accents.
