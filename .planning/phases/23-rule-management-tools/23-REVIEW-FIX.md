---
phase: 23-rule-management-tools
fixed_at: 2026-05-06T18:50:14Z
review_path: .planning/phases/23-rule-management-tools/23-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 23: Code Review Fix Report

**Fixed at:** 2026-05-06T18:50:14Z
**Source review:** .planning/phases/23-rule-management-tools/23-REVIEW.md
**Iteration:** 1

**Summary:**

- Findings in scope: 5
- Fixed: 5
- Skipped: 0

## Fixed Issues

### WR-01: Incorrect filter logic in `get_uncategorized_transactions`

**Files modified:** `packages/sync-server/src/ai/tools/index.ts`
**Commit:** 4c4088d4e
**Applied fix:** Changed `all.filter((t: RawTransaction) => !t.category || t.category_name === null)` to `all.filter((t: RawTransaction) => !t.category)`. The OR clause checking `category_name === null` was semantically inconsistent and broadened the filter beyond intended scope.

---

### WR-02: Array values in conditions not validated in `create_rule` UUID check

**Files modified:** `packages/sync-server/src/ai/tools/index.ts`
**Commit:** c1b6fc538
**Applied fix:** Added a flattening step before the UUID validation loop. Iterates `allValues`; if an element is an array (as produced by `oneOf`/`notOneOf` conditions), spreads its items into `flatValues`. The validation loop then runs over `flatValues`, ensuring array-valued conditions are fully checked.

---

### WR-03: Silent tool-not-found in agent loop — tool call dropped without model feedback

**Files modified:** `packages/sync-server/src/ai/agent.ts`
**Commit:** 0a7c4128c
**Applied fix:** Added an `else` branch after the `if (tool)` block. When `allTools.find()` returns `undefined`, pushes a `ToolMessage` with content `"Error: Unknown tool '<name>'."` so the model receives a structured response and can recover instead of looping silently to `MAX_ITERATIONS`.

---

### WR-04: `store` singleton exported from `tools/index.ts` is dead code / naming collision

**Files modified:** `packages/sync-server/src/ai/tools/index.ts`
**Commit:** 0e0717f6c
**Applied fix:** Removed the entire `InMemoryStore` class definition (13 lines) and the `export const store = new InMemoryStore()` line. Neither was imported anywhere; `worker.ts` has its own `InMemoryStore` and `store` that actually hold budget data.

---

### WR-05: `suggest_rules_for_uncategorized` can return deleted-category suggestions

**Files modified:** `packages/sync-server/src/ai/tools/index.ts`
**Commit:** 43cc4cc17
**Applied fix:** Added `.filter(([catId]) => categoryMap[catId])` before `.sort()` in the `topCategoryId` calculation inside `suggest_rules_for_uncategorized`. Categories absent from `categoryMap` (i.e. deleted categories) are excluded before frequency ranking, preventing null `suggestedCategoryName` suggestions from surfacing.

---

**Typecheck result:** `yarn typecheck` passed with 0 errors after all fixes (sync-server and desktop-electron both reported success).

---

_Fixed: 2026-05-06T18:50:14Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
