# Atom Architecture

Atom is a local-first web application. The browser is the game client; a local Node.js process hosts Next.js and owns authoritative gameplay state.

```mermaid
flowchart TB
  Browser["Browser UI — React + MUI v9"]
  Routes["Next.js App Router API"]
  Services["Game services"]
  Rules["Pure game rules and deterministic simulation"]
  DB["SQLite — Drizzle ORM"]
  Scheduler["Local world scheduler"]
  Installer["Windows installer and bundled Node.js"]

  Browser --> Routes
  Routes --> Services
  Services --> Rules
  Services --> DB
  Scheduler --> Services
  Installer --> Browser
  Installer --> Scheduler
```

## Runtime responsibilities

- **Browser UI:** renders gameplay and sends validated actions; it does not decide authoritative outcomes.
- **API routes:** parse requests, enforce request limits, call game services, and return persisted snapshots.
- **Game services:** coordinate characters, world presence, quests, encounters, economy, inventory, and persistence.
- **Rules and simulation:** deterministic calculations and state transitions, independent of UI rendering.
- **SQLite:** stores characters, world state, events, inventory, quests, encounters, and transactions.
- **World scheduler:** advances bounded world simulation inside the local Node.js process, independent of browser activity.
- **Installer:** installs the application/runtime while keeping persistent player data separate from application files.

## Data and safety boundaries

- Validate external input at API boundaries with Zod.
- Keep database writes transactional where multiple state changes must succeed together.
- Use stable action/event identifiers for replay-safe transactions.
- Keep SQLite migrations additive and back up existing databases before applying pending migrations.
- Bind the local server to loopback; do not expose the game server to the local network by default.
- Preserve saves on application upgrades and uninstall.
