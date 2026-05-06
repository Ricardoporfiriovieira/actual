---
plan: 23-01
phase: 23-rule-management-tools
status: complete
completed: 2026-05-06
---

## Summary

Added two read-only rule management tool functions to `tools/index.ts`: `list_rules` and `suggest_rules_for_uncategorized`. Both are Wave 1 prerequisites for the write tools in Plan 02.

## What Was Built

- **`UUID_REGEX`** — module-scope constant matching 8-4-4-4-12 hex UUID format
- **`resolveId()`** — module-scope pure helper: resolves UUID strings to human-readable names via a category map; returns `[uuid]` for unresolvable UUIDs
- **`list_rules(context)`** — calls `context.send('rules-get')` + `context.send('get-categories')`, builds a categoryMap, formats each rule as `{ id, stage, conditionsOp, conditionsSummary, actionsSummary }` with resolved names; returns `redact({ count, rules })`
- **`suggest_rules_for_uncategorized(context)`** — calls `context.send('query')` + `context.send('get-categories')`, groups uncategorized transactions by payee_name, infers most-common category via frequency map, returns up to 10 suggestions with `{ payeeName, suggestedCategoryName, suggestedCategoryId, transactionCount, sampleTransactions }`; returns `redact({ count, suggestions })`

## Key Files

- **Modified**: `packages/sync-server/src/ai/tools/index.ts` — added `RuleEntity` import, `UUID_REGEX`, `resolveId`, `list_rules`, `suggest_rules_for_uncategorized`

## Verification

```
✓ export async function list_rules — line 72
✓ export async function suggest_rules_for_uncategorized — line 112
✓ UUID_REGEX module-scope — line 7
✓ resolveId module-scope — line 10
✓ RuleEntity import — line 2
✓ yarn typecheck passes — 0 errors
```

## Self-Check: PASSED

- Both functions exported from tools/index.ts
- Both call `context.send` and wrap results in `redact()`
- `UUID_REGEX` and `resolveId()` are module-scope helpers (not inside functions)
- `suggest_rules_for_uncategorized` caps output at 10 suggestions
- No modification to agent.ts (registration deferred to Plan 02)
- `yarn typecheck` passes with no new errors
