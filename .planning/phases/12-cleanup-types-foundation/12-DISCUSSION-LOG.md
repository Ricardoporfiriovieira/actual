# Phase 12: Cleanup & Types Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-26
**Phase:** 12-cleanup-types-foundation
**Areas discussed:** None (user deferred all decisions to Claude)

---

## Gray Areas Presented

| Area                      | Options Considered                                  | Selected            |
| ------------------------- | --------------------------------------------------- | ------------------- |
| PendingAction type detail | Full shape now vs. loose `create_rule` for Phase 15 | Claude's Discretion |
| ActionCollector design    | Append-only vs. validated/deduplicating             | Claude's Discretion |
| Cleanup strategy          | Hard delete vs. unregister-only                     | Claude's Discretion |

**User's choice:** "none" — deferred all gray areas to Claude

---

## Claude's Discretion

All three areas were deferred by the user. Decisions made:

- **Cleanup:** Hard delete `categorize_transactions_auto` from both `tools/index.ts` and `agent.ts` — dead code is worse than no code, and TOOL-02 says "removed"
- **PendingAction types:** Both variants defined fully now — Phase 13 needs `AgentQueryResult` and Phase 14 needs the full union for UUID validation; the `create_rule` shape is derived directly from ROADMAP.md Phase 15 success criteria
- **ActionCollector:** Simple append-only class — no validation or deduplication (that's Phase 14's job); tests use vitest co-located in `src/ai/action-collector.test.ts`

## Deferred Ideas

- `clear()` method on ActionCollector — not needed for v1.4 scope
- Server-side action deduplication — belongs in Phase 14 frontend safety gates
