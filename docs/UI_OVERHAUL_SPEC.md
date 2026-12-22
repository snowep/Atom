# Atom UI/UX overhaul — component examples

Status: implementation candidate on `feat/uiux-overhaul-v0.1.20`.

## Design direction

Keep the existing **ink and bronze** visual identity and the current Jianghu AppBar. Make the app feel like a readable illustrated-RPG interface without depending on character or scenery images. MUI v9 remains the only component system. Material 3 ideas are used as hierarchy and interaction guidance; this is not a second Material 3 component implementation.

The redesign is structural rather than decorative:

- One bronze accent for selection and primary actions; semantic colors remain reserved for success, warning and error.
- Serif display headings for story and page titles; system sans-serif for controls, body copy and data.
- Quiet dark surfaces with a consistent 12px radius, restrained borders and no stacked decorative shadows.
- Clearer page headers, less duplicated panel chrome, readable line length and more consistent content spacing.
- Keyboard-visible focus, useful accessible names, reduced-motion support and touch-sized navigation/map controls.
- Preserve all game rules, navigation labels, save shape, routes, combat outcomes, quest actions and updater behavior.

## Component-by-component examples

The snippets below show the target patterns. They use the existing MUI v9 dependency and are representative of the components updated in this pass.

### 1. AppBar and brand header — retain

Keep the existing compact Jianghu AppBar because it is already the strongest shared element. The overhaul only keeps its height, spacing and surface consistent with the theme.

```tsx
<AppBar position="sticky" elevation={0} color="transparent">
  <Toolbar sx={{ maxWidth: 1440, width: "100%", mx: "auto", minHeight: 64 }}>
    <Avatar variant="rounded" sx={{ bgcolor: "rgba(196,160,106,.14)", color: "primary.main" }}>
      江
    </Avatar>
    <Box>
      <Typography fontWeight={800} letterSpacing=".17em">JIANGHU</Typography>
      <Typography variant="caption" color="text.secondary">A LIVING MARTIAL WORLD</Typography>
    </Box>
    <Box sx={{ flex: 1 }} />
    <AccountMenu enabled={authEnabled} />
  </Toolbar>
</AppBar>
```

### 2. Sidebar navigation — single accent, explicit active state

Replace the current set of differently colored icon tiles with one consistent bronze treatment. Keep the current destinations and desktop/mobile Drawer behavior.

```tsx
<ListItemButton
  selected={view === item.id}
  onClick={() => setView(item.id)}
  sx={{
    minHeight: 48,
    borderRadius: 1.5,
    border: "1px solid transparent",
    borderLeft: "3px solid",
    borderLeftColor: view === item.id ? "primary.main" : "transparent",
    bgcolor: view === item.id ? "rgba(196,160,106,.10)" : "transparent",
  }}
>
  <ListItemIcon>
    <Avatar variant="rounded" sx={{ bgcolor: "rgba(196,160,106,.10)", color: "primary.light" }}>
      <ExploreRounded />
    </Avatar>
  </ListItemIcon>
  <ListItemText primary="World" />
</ListItemButton>
```

### 3. Page header — one H1, concise description, optional action

Use the shared `GamePageHeader` on World, Map, Stories, Quests, Chronicle and Codex. The header now has a small accent rule, balanced title wrapping and a consistent bottom divider.

```tsx
<GamePageHeader
  eyebrow="THE TEN REGIONS"
  title="Jianghu Map"
  description="Choose a connected destination. Distant locations cannot be selected directly."
  action={<Button variant="contained">Current action</Button>}
/>
```

### 4. Surfaces and section panels — fewer competing containers

Use outlined Paper only when a section needs a visible boundary. The central MUI theme owns the surface color, radius and border treatment.

```tsx
<Paper component="section" variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
  <Typography component="h2" variant="h6">Quick supplies</Typography>
  <Stack spacing={1.25} sx={{ mt: 1.5 }}>
    <Stack direction="row" justifyContent="space-between">
      <Typography variant="body2">Healing Pill</Typography>
      <Button size="small">Use</Button>
    </Stack>
  </Stack>
</Paper>
```

### 5. Buttons and icon controls — clear hierarchy

Contained buttons are reserved for the primary action in a group. Outlined buttons are secondary actions; text buttons are low-priority actions. Icon buttons have an accessible label and a 44px target.

```tsx
<Stack direction="row" spacing={1}>
  <Button variant="contained">Talk</Button>
  <Button variant="outlined" color="inherit">Inspect</Button>
  <Button variant="text" color="inherit">Dismiss</Button>
  <IconButton aria-label="Open navigation"><MenuRounded /></IconButton>
</Stack>
```

### 6. Inputs and search — one field language

Outlined fields share the same height, radius, border and focus behavior. Search fields keep a visible label and a programmatic name.

```tsx
<TextField
  fullWidth
  size="small"
  label="Search the chronicle"
  value={query}
  onChange={(event) => setQuery(event.target.value)}
  slotProps={{ htmlInput: { "aria-label": "Search chronicle entries" } }}
/>
```

### 7. Status chips — short, readable states

Use chips for compact status only: Available, In progress, Ready to claim, Completed, Locked and similar states. Color supplements the text rather than replacing it.

```tsx
<Chip size="small" color="success" variant="outlined" label="Completed" />
<Chip size="small" color="warning" variant="outlined" label="Ready to claim" />
<Chip size="small" variant="outlined" label="In progress" />
```

### 8. Alerts and explanatory notices — inline, not modal

Keep recoverable information in an inline alert. Use severity only when it communicates actual meaning.

```tsx
<Alert severity="info" variant="outlined">
  You can review quests anywhere. Accept requests and claim rewards at the quest board.
</Alert>
```

### 9. Progress indicators — labeled and tabular

Progress values use tabular numerals and a consistent 7px track. Every progress indicator has a meaningful accessible name.

```tsx
<Stack spacing={0.75}>
  <Stack direction="row" justifyContent="space-between">
    <Typography variant="caption">Objective progress</Typography>
    <Typography variant="caption" fontWeight={700}>3 / 5</Typography>
  </Stack>
  <LinearProgress aria-label="Herbalist request progress" variant="determinate" value={60} />
</Stack>
```

### 10. NPC cards — identity first, actions second

Keep NPC name and occupation directly under the name. Concealed identities remain concealed until the existing discovery rules reveal them. Talk remains the primary action; secondary checks remain available without turning every card into an equal-weight button cluster.

```tsx
<Paper component="article" variant="outlined" sx={{ p: 2 }}>
  <Typography component="h2" variant="subtitle1" fontWeight={700}>Mei Rulan</Typography>
  <Typography variant="caption" color="text.secondary">Herbalist · Willowbank</Typography>
  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
    A careful village physician who keeps track of local remedies.
  </Typography>
  <Button variant="contained" size="small" sx={{ mt: 1.5 }}>Talk</Button>
</Paper>
```

### 11. NPC conversation — readable transcript and focused composer

Messages are visually separated by speaker, the NPC identity stays in the header, quick topics are optional shortcuts, and the free-text field remains the main composer. Existing deterministic interpretation, prepared replies, D20 checks and memory changes are unchanged.

```tsx
<Paper component="section" variant="outlined" sx={{ p: 2.5 }}>
  <Stack direction="row" justifyContent="space-between">
    <Box>
      <Typography variant="overline" color="primary.light">Conversation</Typography>
      <Typography component="h2" variant="h6">Mei Rulan</Typography>
      <Typography variant="caption" color="text.secondary">Herbalist</Typography>
    </Box>
    <Button color="inherit" onClick={onClose}>Close</Button>
  </Stack>
  <Stack spacing={1}>
    {messages.map((message) => (
      <Paper key={message.id} variant="outlined" sx={{ p: 1.5 }}>
        <Typography variant="caption" color="text.secondary">{message.speaker}</Typography>
        <Typography variant="body2">{message.text}</Typography>
      </Paper>
    ))}
  </Stack>
  <TextField fullWidth multiline maxRows={3} label="Write or search a reply" />
  <Button variant="contained" disabled={!replyDraft.trim()} onClick={sendReply}>Send reply</Button>
  <Stack spacing={0.75}>
    {suggestions.map((suggestion) => (
      <Button key={suggestion.id} variant="outlined" onClick={() => sendPreparedReply(suggestion)}>
        {suggestion.message}
      </Button>
    ))}
  </Stack>
</Paper>
```

### 12. Story scene and choices — narrative before controls

Story text stays in a clearly separated reading surface. Each choice uses a full-width text button, with the check type and DC presented as supporting information. This preserves the existing authored story and choice resolution.

```tsx
<Paper component="article" variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
  <Typography variant="overline" color="primary.main">SCENE</Typography>
  <Typography variant="body1" sx={{ mt: 1, lineHeight: 1.9 }}>
    The woodcutter lowers his voice as the forest wind changes.
  </Typography>
  <Stack spacing={1} sx={{ mt: 2 }}>
    <Button fullWidth variant="outlined" color="inherit" sx={{ justifyContent: "flex-start", textAlign: "left" }}>
      <Box>
        <Typography fontWeight={700}>Question the woodcutter</Typography>
        <Typography variant="caption" color="text.secondary">Ask about the tracks near the river.</Typography>
      </Box>
    </Button>
  </Stack>
</Paper>
```

### 13. Quest entry — status, objective, reward and one action

Each quest is an article with one clearly visible status, a labeled progress bar, reward details and the single action currently valid for that quest.

```tsx
<Paper component="article" variant="outlined" sx={{ p: 2.5 }}>
  <Stack direction="row" justifyContent="space-between">
    <Typography component="h2" variant="h6">A Healer's Request</Typography>
    <Chip size="small" color="warning" variant="outlined" label="Ready to claim" />
  </Stack>
  <LinearProgress aria-label="Quest objective progress" variant="determinate" value={100} />
  <Typography variant="caption" color="text.secondary">Reward · 40 coins · 2 reputation</Typography>
  <Button variant="contained" size="small">Claim reward</Button>
</Paper>
```

### 14. Map destination marker and legend — touch-sized and explicit

Map markers remain MUI buttons. The current location is announced as current, reachable routes remain actionable and unreachable routes remain disabled. The connected-route rule is unchanged.

```tsx
<Button
  aria-label="Travel to Whispering Bamboo Forest"
  disabled={!reachable}
  variant="outlined"
  sx={{ minHeight: 44, borderRadius: 1.5, whiteSpace: "nowrap" }}
  onClick={() => onTravel("forest")}
>
  Bamboo Forest
</Button>
<Stack direction="row" spacing={1}>
  <Chip color="primary" label="Current location" />
  <Chip variant="outlined" label="Connected route" />
  <Chip variant="outlined" disabled label="Unavailable route" />
</Stack>
```

### 15. Character sheet, progression and Codex entries — consistent information rows

CharacterStudio, CharacterCreationWizard, CharacterProgressionPanel and JianghuCodex keep their current sections and controls. Their Paper, tabs, form fields, chips, progress and buttons inherit the shared tokens rather than introducing one-off card styles.

```tsx
<Paper component="section" variant="outlined" sx={{ p: 2.5 }}>
  <Typography component="h2" variant="h6">Character progression</Typography>
  <Typography variant="body2" color="text.secondary">Sword Disciple · Herbalist · Qi Condensation</Typography>
  <LinearProgress aria-label="Cultivation stage progress" value={65} variant="determinate" />
  <Divider sx={{ my: 2 }} />
  <Button variant="outlined">Adopt path</Button>
</Paper>
```

### 16. Chronicle entry — a dated event, not a generic content card

Chronicle entries use a timeline marker, day label, event title and readable description. An explicit empty state explains what will appear here.

```tsx
<Paper component="article" variant="outlined" sx={{ p: 2.25 }}>
  <Chip size="small" variant="outlined" label="Day 4" />
  <Typography component="h2" variant="h6">Tracks in the Bamboo</Typography>
  <Typography variant="body2" color="text.secondary">
    You discovered fresh tracks near the eastern riverbank.
  </Typography>
</Paper>
```

### 17. Dice and combat result — result first, calculation second

DiceRoll and CombatManeuverControls retain their current mechanics. The shared theme standardizes the result surface, labels and controls; the actual roll and damage values remain transparent.

```tsx
<Paper role="status" aria-live="polite" variant="outlined" sx={{ p: 2 }}>
  <Typography variant="overline" color="text.secondary">D20 CHECK · ADVANTAGE</Typography>
  <Typography variant="h5" fontWeight={800}>17 + 3 = 20</Typography>
  <Typography variant="caption" color="text.secondary">Difficulty 15</Typography>
  <Chip size="small" color="success" label="Success" />
</Paper>
```

### 18. Campaign, account and updater utilities — secondary surfaces

CampaignPanel, AccountMenu, CloudSaveButton, AppVersion and GitHubUpdateNotifier inherit the shared buttons, tabs, inputs, alerts and surface styles. Their API calls, permission checks, updater behavior and account flow are not changed by the visual pass.

## Files directly updated in this pass

- `src/app/providers.tsx` — central MUI v9 typography, palette, component and interaction tokens.
- `src/app/globals.css` — global canvas, scroll and focus treatment; current AppBar treatment retained.
- `src/components/GamePageHeader.tsx` — shared page header.
- `src/components/JianghuGame.tsx` — sidebar icon and selected-state treatment.
- `src/components/JianghuMap.tsx` — destination accessibility, marker touch targets and responsive map composition.
- `src/components/QuestJournal.tsx` — structured quest articles and labeled progress.
- `src/components/ChronicleView.tsx` — timeline entry hierarchy and useful empty state.
- `src/components/MilestonePanels.tsx` — NPC conversation, gameplay panel and action presentation.
- `tests/e2e/streaming-ui-quality.spec.ts` — update the surface-radius contract to the new 12px MUI surface.

Other MUI-based screens (Character Studio, character creation, Codex, campaign, account and updater) receive the central theme treatment without changing their game behavior.

## Acceptance and exclusions

- MUI v9 remains the only component system; no new package or image asset is required.
- Do not change the save schema, gameplay domain logic, D20 math, NPC/quest outcomes, API contracts or version metadata.
- Preserve navigation names, tab names, action labels and the AppBar.
- Run lint, typecheck, unit tests, all four Playwright shards and production build on the latest PR head.
- Check for horizontal overflow at 320, 390, 768, 1024 and 1440px, visible focus, minimum touch targets, reduced motion and hydration warnings.
