# ATOM — Five-Year Product Roadmap (2027–2031)

> Direction: an idle evolution game spanning the universe's origin through intergalactic intelligence. The Observer controls progression. The universe may accumulate resources while time passes, but it never advances an era or authorizes a milestone without an explicit player action.

This roadmap is a planning baseline. Feature order and dates may change as the game is tested.

## Current baseline — December 2026

Implemented on `main`:

- Next.js App Router, React, TypeScript, and MUI v9 application shell.
- Playable cosmic-origin loop with passive Energy generation.
- Particle, electron, and hydrogen resource progression.
- Production structures and resource conversion.
- Manually authorized milestones for first particles, first atoms, and first stars.
- Local browser save with one-second idle ticks and offline progress capped at seven days.
- Chronicle timeline from the Big Bang through Cosmic Dawn, with uncertainty/evidence labels.
- Deployment-version check that prompts the player to reload when a newer build is available.
- CI quality gates for lint, typecheck, unit tests, and production build.

Current technical limitation: game saves are browser-local. There is no player account, cloud save, or leaderboard yet.

## 2027 — Foundation, player identity, and cosmic origin

**Goal:** turn the prototype into a reliable, persistent game and complete the first cosmic chapter.

### Q1 — Core engine and cosmic origin
- Harden the deterministic game simulation and resource economy.
- Add versioned save migrations and robust save validation.
- Complete stellar resource production: hydrogen consumption, fusion output, helium, and energy.
- Add star formation and stellar lifecycle states.
- Keep all era and milestone transitions explicitly player-triggered.
- Expand unit, integration, and end-to-end coverage.

### Q2 — Accounts and cloud persistence
- Add optional **Continue with Google** sign-in.
- Use **Better Auth** for authentication and Google OAuth.
- Use **PostgreSQL** as the durable player-data store, with **Drizzle ORM** to match the TypeScript stack. A managed PostgreSQL provider such as Neon can host the database.
- Create a stable internal player UUID. Treat Google's provider subject as the external identity key; do not use email as the primary identity.
- Store only the profile fields the game needs (display name, avatar URL, timestamps, preferences) and provider identity metadata.
- Add guest-first play: players can start immediately, then link a Google account and migrate their local save to their account without losing progress.
- Add authenticated server-side save/load APIs, ownership checks, session security, rate limits, and account deletion/export handling.
- Keep local saves as a recovery/offline cache; define conflict resolution when local and cloud saves differ.
- Do not require sign-in for the core single-player experience.

### Q3 — Supernovae and heavy elements
- Add manually authorized supernova events.
- Introduce carbon, oxygen, silicon, iron, and other stellar nucleosynthesis products.
- Add the next generation of stars and their resource requirements.
- Expand Chronicle entries with dates/ranges, evidence classes, sources, confidence, and disagreements.

### Q4 — Cosmic structures and V1.0
- Unlock galaxies and large-scale cosmic structures.
- Add planetary materials and the first planetary formation systems.
- Balance the opening campaign and improve onboarding, accessibility, responsiveness, and performance.
- Release V1.0 when the opening loop, save reliability, and cosmic-origin progression meet acceptance criteria.

## 2028 — Origin of life and biological evolution

**Goal:** progress from planetary chemistry to complex life.

- Add planetary environments, oceans, atmosphere, minerals, and organic compounds.
- Model prebiotic chemistry and competing hypotheses as evidence-aware Chronicle content.
- Add self-replicating systems, first cells, metabolism, and photosynthesis.
- Add multicellular life, the Cambrian diversification, and colonization of land.
- Introduce biological resource chains and an evolution tree.
- Add cloud-save reliability monitoring and account recovery improvements.
- Prepare leaderboard foundations only after authoritative server-side game state and score rules exist. Start with opt-in, non-competitive milestones or seasonal records; do not trust client-submitted scores.

## 2029 — Human origins and ancient civilization

**Goal:** build the transition from biological evolution to human societies.

- Add human evolution, cognition, language, fire, tools, and social organization.
- Add agriculture, settlements, domestication, writing, trade, and governance.
- Add ancient civilization chapters: Mesopotamia, Egypt, Indus Valley, China, Greece, and Rome.
- Integrate Biblical accounts alongside archaeology, written records, scientific evidence, and historical scholarship. Clearly label evidence type, confidence, and areas of disagreement.
- Introduce population, economy, culture, knowledge, and diplomacy systems.
- Launch the first full leaderboard if the game has stable cloud saves, server-authoritative progression, anti-cheat validation, and clear ranking rules.

## 2030 — Historical civilization and industrial age

**Goal:** model the growth of institutions, knowledge, industry, and the modern world.

- Add medieval societies and knowledge networks, including the Islamic Golden Age.
- Add the Renaissance, printing revolution, Protestant Reformation, Scientific Revolution, and Age of Exploration.
- Add the First and Second Industrial Revolutions, steam, railways, electricity, mass production, and telecommunications.
- Add World War I, the interwar period, World War II, the Cold War, and the Space Race.
- Add the Digital Revolution, computing, networks, and the Internet.
- Expand diplomacy, trade, institutions, and large-scale population systems.
- Improve leaderboard seasons, ranking integrity, moderation, and privacy controls as player activity warrants.

## 2031 — Future civilization and intergalactic intelligence

**Goal:** extend the simulation from the modern world into plausible and speculative futures.

- Add advanced computing and artificial intelligence.
- Add genetic engineering and advanced biological technologies.
- Add lunar and Martian settlement, space industry, and planetary engineering.
- Add interplanetary and interstellar exploration.
- Add megastructures and large-scale energy collection concepts.
- Add galactic-scale civilization and intelligence.
- Clearly distinguish established science, plausible extrapolation, and speculative concepts in the Chronicle.

## Cross-cutting systems

- **Observer influence:** grows with progression, but never removes the player's authority over era transitions.
- **Research and evolution:** explicit unlocks with prerequisites, costs, and readable explanations.
- **Resources and economy:** resource definitions and conversion rules are data-driven; resource types change as the simulation advances.
- **Chronicle:** each entry carries a date or range, geography/context, narrative, source references, evidence classification, confidence, disagreements, related unlocks, and revision history.
- **Save architecture:** versioned schemas, migrations, validation, backups, and a clear local/cloud conflict policy.
- **Identity and privacy:** optional Google sign-in, minimal profile data, secure sessions, account export/deletion, and no public exposure of email addresses.
- **Leaderboard integrity:** server-authoritative score calculation, validated progression snapshots, rate limiting, abuse detection, season boundaries, and transparent ranking rules. Never accept a leaderboard score as trustworthy merely because the browser submits it.
- **Quality:** automated tests, accessibility, responsive UI, localization readiness, performance budgets, and deployment health checks.

## Authentication and leaderboard architecture

Planned sequence:

1. Guest play remains available and creates a local save.
2. Google OAuth authenticates the person through Better Auth.
3. The server maps the Google identity to an internal immutable player UUID.
4. PostgreSQL stores the player profile and cloud save; Drizzle manages schema and migrations.
5. Linking an account imports the guest save through a validated migration path. The player must not silently overwrite a newer cloud save.
6. The game server validates progression and computes eligible leaderboard metrics.
7. Leaderboards read server-owned score records, not arbitrary client-provided totals.

Initial account data model (to be refined during implementation):

- `users`: internal UUID, display name, avatar URL, created/updated timestamps.
- `accounts`: Better Auth provider identity, provider account ID, user UUID; never store raw OAuth secrets in game tables.
- `sessions`: server-managed authentication sessions.
- `player_saves`: user UUID, schema version, save payload, revision, updated timestamp.
- Future `leaderboard_entries`: user UUID, season, metric, validated score, progression snapshot reference, rank metadata.

Leaderboard launch is deliberately later than authentication. Login and cloud saves establish durable identity and trusted persistence first; competitive ranking follows only when score calculation and validation are server-authoritative.

## Release checkpoints

| Target | Release checkpoint |
|---|---|
| 2027 Q1 | Cosmic-origin engine and stellar progression alpha |
| 2027 Q2 | Optional Google sign-in and cloud-save beta |
| 2027 Q3 | Supernovae and heavy-element progression |
| 2027 Q4 | Cosmic-origin V1.0 |
| 2028 | Life and biological evolution update |
| 2029 | Human origins, ancient civilizations, first full leaderboard |
| 2030 | Historical civilization and industrial-age update |
| 2031 | Future civilization and intergalactic intelligence update |

## Non-negotiable design rules

1. The universe accumulates resources; it does not autonomously progress through eras.
2. Every major milestone and era transition requires an explicit Observer action.
3. Historical claims must distinguish evidence, interpretation, uncertainty, and speculation.
4. Biblical history is included in the integrated historical narrative without disguising differences between theological, archaeological, and scientific claims.
5. Accounts are optional for single-player play. Google sign-in exists to enable durable cloud identity and future shared features, not to block access to the game.
6. Leaderboards must be based on validated server-side state, not client trust.
