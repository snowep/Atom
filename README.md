# ATOM

A real-time idle evolution game. The player is an Observer born with the universe, beginning at the Big Bang and gradually developing the ability to influence cosmic, biological, and civilizational evolution.

## V1 foundation

- Next.js App Router, React, TypeScript, and MUI v9.
- Passive accumulation for foundational resources, including offline progress.
- Production structures and conversion chains for advanced resources.
- Evolution and era progression are player-triggered. The universe does not advance automatically.
- A source-aware historical chronicle integrating Biblical accounts, archaeology, scientific evidence, and historical scholarship.

## Development

```bash
pnpm install
pnpm dev
```

## Current milestone

V1.0: playable cosmic-origin resource loop. The first playable slice begins with Energy and unlocks elementary particles, atoms, and first stars through manual research milestones. Progress is stored locally in the browser for this prototype.

## Roadmap

See [ROADMAP.md](./ROADMAP.md) for the five-year plan (2027–2031), including stellar progression, optional Google sign-in, cloud saves, and the later leaderboard architecture.

## Cosmic Origin chronology

The opening campaign follows the scientific timeline from the Big Bang to the first stars. Dates are expressed as elapsed time after the Big Bang because the universe has no meaningful external calendar year at its beginning.

- Big Bang: approximately 13.8 billion years ago.
- Primordial particle era: the first fractions of a second through the first minutes.
- Primordial nucleosynthesis: mainly hydrogen and helium nuclei form within the first few minutes.
- Recombination: approximately 380,000 years after the Big Bang; neutral atoms form and the cosmic microwave background is released.
- Cosmic Dark Ages: from recombination until the first luminous sources form.
- Cosmic Dawn: the first stars ignite within the first few hundred million years. The exact first-star date remains an active research question; estimates and observational constraints are shown as ranges rather than a false exact timestamp.

The in-game resource economy is an abstraction. The Chronicle carries the historical/scientific dates; idle production never advances a historical milestone without the Observer's explicit authorization.

### Initial scientific references

- NASA, [Hubble: The Big Bang](https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-big-bang/)
- NASA, [First Stars: Timeline of the Universe](https://science.nasa.gov/asset/webb/first-stars-timeline-of-the-universe/)
- ESA, [Cosmic eras](https://www.esa.int/Science_Exploration/Space_Science/Cosmic_eras)
- ESA, [Planck reveals first stars were born late](https://www.esa.int/Science_Exploration/Space_Science/Planck_reveals_first_stars_were_born_late)


## Local GitHub auto-updater

ATOM is designed to run on your Windows PC with `pnpm dev`. The `dev` command starts the Next.js development server and a local Node.js updater in the same terminal.

- The updater checks `origin/main` every 60 seconds, beginning 15 seconds after startup.
- When GitHub `main` has new commits, it runs `git fetch origin main` followed by `git pull --ff-only origin main`.
- Next.js development mode detects pulled source changes and recompiles/reloads the app; no hosting provider or deployment is involved.
- If `package.json` or `pnpm-lock.yaml` changes, the updater runs `pnpm install --no-frozen-lockfile` after the pull.
- It never pulls while the working tree has uncommitted changes, never force-resets local history, and refuses to update if the checked-out branch is not `main` or local and remote history have diverged.
- Existing game progress remains in browser local storage and is not modified by Git operations.

Requirements: clone the repository, check out `main`, install Git, Node.js, and pnpm, then run `pnpm install` once and `pnpm dev`. Keep the terminal open while playing. Stop both the updater and dev server with Ctrl+C.

Use `pnpm dev:next` only when you intentionally want to run Next.js without the GitHub updater.
