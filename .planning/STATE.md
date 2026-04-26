# Project State: Actual Budget Enhancements

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-25)

**Core value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current focus:** v1.3 AI Chat Polish — Phase 10: Language & Localization.

## Current Position

Phase: 10 of 11 (Language & Localization)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-04-25 — v1.3 roadmap created (Phases 10-11)

[░░░░░░░░░░░░░░░░░░░░] 0% (Milestone v1.3 — 0/2 phases complete)

## Performance Metrics

**Velocity:**

- Total plans completed: 0 (v1.3)
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
| ----- | ----- | ----- | -------- |
| -     | -     | -     | -        |

_Updated after each plan completion_

## Accumulated Context

### Key Decisions

- **Backend Orchestration:** AI logic runs on `sync-server` to protect API keys.
- **LangChain:** Chosen for tool calling and multi-step reasoning.
- **JSON-only Output:** Agent output is restricted to structured JSON for safety.
- **Budget data delivery:** Frontend fetches budget data via `send()` and ships it in the `/ai/query` body — server never opens the budget file (E2EE preserved).
- **In-memory budget store:** Worker holds a `BudgetPayload` snapshot in memory; tools read from it directly without calling loot-core APIs from the server.

### Pending Todos

- [ ] Prompt engineering for PT-BR language instruction (Phase 10)
- [ ] Audit AgentSidebar.tsx for all hardcoded English strings (Phase 10)
- [ ] Choose and integrate Markdown rendering library for chat (Phase 11)
- [ ] Implement R$ 1.234,56 monetary formatter (Phase 11)

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-04-25
Stopped at: Roadmap created — Phases 10 and 11 defined for v1.3.
Resume file: None
