# Project State: Actual Budget Enhancements

## Project Reference

**Core Value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current Focus:** v1.3 AI Chat Polish.

## Current Position

**Phase:** Not started (defining requirements)
**Plan:** —
**Status:** Defining requirements
**Last activity:** 2026-04-25 — Milestone v1.3 started

[░░░░░░░░░░░░░░░░░░░░] 0% (Milestone v1.3 — 0 phases complete)

## Performance Metrics

- **Requirement Coverage:** TBD (roadmap not yet created)
- **Phase Progress:** 0 phases complete (v1.3)
- **Plan Completion:** 0 plans

## Accumulated Context

### Key Decisions

- **Backend Orchestration:** AI logic runs on `sync-server` to protect API keys.
- **LangChain:** Chosen for tool calling and multi-step reasoning.
- **JSON-only Output:** Agent output is restricted to structured JSON for safety.
- **Budget data delivery:** Frontend fetches budget data via `send()` and ships it in the `/ai/query` body — server never opens the budget file (E2EE preserved).
- **In-memory budget store:** Worker holds a `BudgetPayload` snapshot in memory; tools read from it directly without calling loot-core APIs from the server.

### Todos & Blockers

- [ ] Define v1.3 requirements and roadmap
- [ ] Agent language: prompt must instruct PT-BR responses
- [ ] UI labels: AgentSidebar.tsx has hardcoded EN strings
- [ ] Markdown rendering: agent returns Markdown but it renders as plain text
- [ ] Monetary formatting: values shown as raw numbers, need R$ 1.234,56 format
- [ ] Loading indicator: no feedback while agent is processing

## Session Continuity

**Last Action:** Milestone v1.3 started — AI Chat Polish scope confirmed.
**Resume File:** `.planning/STATE.md`
**Next Step:** `/gsd-plan-phase [N]` after roadmap is created.
