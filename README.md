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


## GitHub main update checks

The app checks the deployed build revision against the current `main` branch through the public GitHub API. It checks on startup, when the browser regains focus, and every five minutes. The manual **Check GitHub main** control runs the same check immediately.

- If GitHub `main` is ahead of the running deployment, the app reports that the server must deploy the newer commit. Reloading alone cannot install source code that the server has not deployed.
- If the hosting platform deploys a newer build, the app offers a reload. Reloading keeps the existing browser save in local storage.
- The deployed build must expose its source commit SHA. Vercel supplies `VERCEL_GIT_COMMIT_SHA`; other hosts should set `ATOM_BUILD_SHA` to the full 40-character commit SHA during build/deployment.
- Connect the repository's `main` branch to a deployment provider with automatic production deployments enabled. This repository does not currently contain provider-specific deployment credentials or configuration, so GitHub Actions cannot independently pull and replace a live production server.
- GitHub API checks are cached for five minutes to limit unauthenticated API usage. If GitHub is temporarily unavailable or rate-limited, the game remains playable and the check can be retried.
