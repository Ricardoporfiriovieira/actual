# Project State: Actual Budget Enhancements

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-26)

**Core value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current focus:** v1.4 Agent Write-Back & Categorization — roadmap created, ready to plan Phase 12.

## Current Position

Phase: 12 (Cleanup & Types Foundation) — Context captured, ready to plan
Plan: —
Status: CONTEXT.md written, awaiting phase planning
Last activity: 2026-04-26 — Phase 12 context captured (all decisions at Claude's discretion)

[░░░░░░░░░░░░░░░░░░░░] 0% (Milestone v1.4 — 0/4 phases complete)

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
- **pendingActions pattern:** Server accumulates write-back actions in `ActionCollector`; returns them in HTTP response body; frontend executes via loot-core `send()`. Server never mutates budget SQLite (E2EE constraint).
- **Safety gates before execution:** SAFE-01 (UUID validation) and SAFE-02 (confirmation modal) must be implemented before INFRA-05 (frontend execution) — Phase 14 groups all four together.
- **Batch mutations:** Use `transactions-batch-update` for categorization to avoid partial failure; `rule-add` for single rule creation (check return value for `result.error`).

### Pending Todos

- [x] Capture Phase 12 context (2026-04-26)
- [ ] Plan Phase 12: Cleanup & Types Foundation (TOOL-02, INFRA-01, INFRA-02)
- [ ] Research loot-core rule engine API (`rules-add`, `RuleEntity`) before implementing Phase 15 create_categorization_rule tool
- [ ] Research correct transaction update command (`transaction-update` vs `transactions-batch-update`) — confirmed: use `transactions-batch-update` for batch
- [ ] Deferred from v1.3: PT-BR locale, Markdown rendering, R$ formatter (low priority)

### Blockers/Concerns

None.

## Session Continuity

Last session: 2026-04-26
Stopped at: Phase 12 context captured — ready for planning.
Resume file: `.planning/phases/12-cleanup-types-foundation/12-CONTEXT.md`
Next action: `/gsd-plan-phase 12`
