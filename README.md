# Atom

A local-first, browser-based Wuxia/Murim role-playing game.

## Project status

The repository has been initialized. The approved planning baseline, technical architecture, M0–M6 roadmap, rules and dice requirements, and branch/version governance are being recorded on the dedicated `docs/atom-master-plan` branch.

- [Atom Master Plan](https://github.com/snowep/Atom/tree/docs/atom-master-plan/docs/MASTER_PLAN.md)
- [Branch and Version Policy](https://github.com/snowep/Atom/tree/docs/atom-master-plan/docs/BRANCH_AND_VERSION_POLICY.md)
- [Decision Log](https://github.com/snowep/Atom/tree/docs/atom-master-plan/docs/DECISIONS.md)

## Fixed project constraints

- React, Next.js App Router, TypeScript, and MUI v9.
- Local Node.js application server and local SQLite database.
- Browser-based gameplay; no Electron or embedded desktop browser.
- Windows installer from the foundation milestone.
- GitHub `main` update notifications only; no automatic downloading or installing.
- No external AI models or hosted AI services. Any future AI is Atom-owned and built from scratch.
- D&D SRD-derived mechanics, including the complete polyhedral dice set, adapted to an original Wuxia/Murim game.

See the master plan for the complete scope and acceptance criteria.
