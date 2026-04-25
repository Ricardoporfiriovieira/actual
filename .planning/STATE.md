# Project State: Actual Budget Enhancements

## Project Reference

**Core Value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current Focus:** v1.1 AI Agent Integration - Secure, backend-driven financial copilot.

## Current Position

**Phase:** Phase 4: AI Backend Foundation
**Plan:** 04-03 (next, blocked) — 04-01 and 04-02 complete
**Status:** Paused mid-phase — re-discussing the loot-core ↔ sync-server data-access boundary before Wave 3

[||||░░░░░░░░░░░░░░░░░░] 20% (Milestone v1.1)

## Performance Metrics

- **Requirement Coverage:** 100% (17/17 v1.1 requirements mapped)
- **Phase Progress:** 0/3 phases complete in this milestone
- **Plan Completion:** 2/5 plans (04-01 secrets/encryption, 04-02 worker isolation)

## Accumulated Context

### Key Decisions

- **Backend Orchestration:** AI logic runs on `sync-server` to protect API keys.
- **LangChain:** Chosen for tool calling and multi-step reasoning.
- **JSON-only Output:** Agent output is restricted to structured JSON for safety.

### Todos & Blockers

- [x] Initialize Phase 4 plan <!-- id: 0 -->
- [ ] Implement AI Backend Foundation (Phase 4) <!-- id: 1 -->
- [ ] Define Tool Layer schema for `loot-core` <!-- id: 2 -->

## Session Continuity

**Last Action:** Plan 04-02 complete — AI worker thread isolation (worker.ts + manager.ts + tests).
**Next Step:** `/gsd-discuss-phase 04 --all` — sync-server has no loot-core dependency today; Plan 04-03's `key_link` to `loot-core/src/server/accounts/sync.ts` (and the worker's stubbed LOAD_BUDGET) need an explicit architectural choice before any tool-layer code lands. Candidates surfaced: (a) bundle `@actual-app/core` into sync-server with platform polyfills, (b) per-budget loot-core IPC subprocess, (c) direct SQLite reads against the budget file. Resume `/gsd-execute-phase 04 --wave 3` once 04-03 is replanned.
