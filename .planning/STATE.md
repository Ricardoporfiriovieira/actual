# Project State: Actual Budget Enhancements

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-25)

**Core value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current focus:** v1.4 Agent Write-Back & Categorization — defining requirements.

## Current Position

Phase: Not started (defining requirements)
Plan: —
Status: Defining requirements
Last activity: 2026-04-26 — Milestone v1.4 started

[░░░░░░░░░░░░░░░░░░░░] 0% (Milestone v1.4 — 0 phases complete)

## Performance Metrics

**Velocity:**

- Total plans completed: 0 (v1.4)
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

- [ ] Research loot-core rule engine API (`rules-add`, `RuleEntity`) before implementing create_categorization_rule tool
- [ ] Research correct transaction update command (`transaction-update` vs `transactions-batch-update`)
- [ ] Deferred from v1.3: PT-BR locale, Markdown rendering, R$ formatter (low priority)

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-04-26
Stopped at: Milestone v1.4 started — defining requirements.
Resume file: None
