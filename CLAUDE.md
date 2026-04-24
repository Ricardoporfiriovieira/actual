# GSD: Pluggy.ai Deduplication — Actual Budget Integration

## Current Project Context
**Goal:** Eliminate duplicate transactions in Pluggy.ai bank sync, specifically for Brazil's Open Finance ecosystem.
**Key Problem:** ID instability during Pending → Cleared transitions.
**Active Phase:** Phase 1 — Diagnostics & Root Cause Analysis.

## Project Documents
- [PROJECT.md](.planning/PROJECT.md)
- [REQUIREMENTS.md](.planning/REQUIREMENTS.md)
- [ROADMAP.md](.planning/ROADMAP.md)
- [STATE.md](.planning/STATE.md)

## GSD Workflow Commands
- `/gsd-discuss-phase <N>` — Clarify approach for a phase
- `/gsd-plan-phase <N>` — Create implementation plans
- `/gsd-transition` — Move to next phase
- `/gsd-progress` — Show project status

## Technical Environment
- **Monorepo:** Use `yarn workspace <pkg> <cmd>` from root.
- **Loot Core:** `packages/loot-core/` contains the sync logic.
- **Sync Logic:** `packages/loot-core/src/server/accounts/sync.ts`.
- **Tests:** `yarn test` (runs Vitest via lage).

---
@AGENTS.md
@.github/agents/pr-and-commit-rules.md
