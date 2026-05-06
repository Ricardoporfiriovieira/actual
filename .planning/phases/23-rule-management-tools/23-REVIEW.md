---
phase: 23-rule-management-tools
reviewed: 2026-05-06T00:00:00Z
depth: standard
files_reviewed: 3
files_reviewed_list:
  - packages/sync-server/src/ai/tools/index.ts
  - packages/sync-server/src/ai/agent.ts
  - packages/sync-server/src/ai/prompts.ts
findings:
  critical: 0
  warning: 5
  info: 4
  total: 9
status: issues_found
---

# Phase 23: Code Review Report

**Reviewed:** 2026-05-06T00:00:00Z
**Depth:** standard
**Files Reviewed:** 3
**Status:** issues_found

## Summary

Three files were reviewed: the tools module (`tools/index.ts`), the agent orchestration loop (`agent.ts`), and the system prompt (`prompts.ts`). The Phase 23 additions — `list_rules`, `suggest_rules_for_uncategorized`, `create_rule`, and `update_rule` — are structurally sound and the confirmation-gate pipeline (collector → pendingActions → frontend confirm) is correctly wired. The main concerns are:

1. A logical inconsistency in `get_uncategorized_transactions` that causes over-counting (filters on `category` but also checks `category_name`).
2. The `store` singleton exported from `tools/index.ts` is never used and conflicts with `worker.ts`'s own `InMemoryStore` — it is dead code that will confuse future readers.
3. `create_rule` validates category UUIDs in a flat loop but silently skips array values (`oneOf`/`notOneOf` conditions), so invalid UUIDs inside arrays are never caught.
4. The agent loop has a silent tool-not-found path that drops a tool call on the floor without feeding an error back to the model, potentially causing the model to retry in an infinite loop up to `MAX_ITERATIONS`.
5. A `console.log` debug artifact remains in `get_uncategorized_transactions`.

---

## Warnings

### WR-01: Incorrect filter logic in `get_uncategorized_transactions` — double-criterion mismatch

**File:** `packages/sync-server/src/ai/tools/index.ts:184-185`
**Issue:** The filter reads `!t.category || t.category_name === null`. The first clause (`!t.category`) correctly identifies uncategorized transactions. The second clause (`t.category_name === null`) is an OR, so a transaction that has a `category` but whose `category_name` happens to be `null` (join not included in the query) is also included as "uncategorized." These two predicates are semantically inconsistent and the OR makes the filter broader than intended — the correct intent is transactions where the category is absent.
**Fix:**

```typescript
const uncategorized = all.filter((t: RawTransaction) => !t.category);
```

### WR-02: Array values in conditions not validated in `create_rule` UUID check

**File:** `packages/sync-server/src/ai/tools/index.ts:271-285`
**Issue:** The validation loop builds `allValues` from `conditions.map(c => c.value)` and `actions.map(a => a.value)`. When a condition uses `op: "oneOf"` or `op: "notOneOf"`, `c.value` is an array of UUIDs. The loop checks `typeof val === 'string'`, so array elements are silently skipped — invalid category UUIDs inside arrays are never caught. The model can pass an array of bad UUIDs and the rule is queued without error.
**Fix:**

```typescript
// Flatten array values before validation
const flatValues: unknown[] = [];
for (const val of allValues) {
  if (Array.isArray(val)) flatValues.push(...val);
  else flatValues.push(val);
}

for (const val of flatValues) {
  if (typeof val === 'string' && UUID_REGEX.test(val) && !categoryMap[val]) {
    return {
      error: `Unknown UUID in conditions/actions: '${val}'. Use list_rules or get_budget_summary to find valid category IDs.`,
    };
  }
}
```

### WR-03: Silent tool-not-found in agent loop — tool call dropped without model feedback

**File:** `packages/sync-server/src/ai/agent.ts:193-220`
**Issue:** When `allTools.find(t => t.name === toolCall.name)` returns `undefined` (tool name not found), the code falls through the `if (tool)` block without adding any `ToolMessage`. The LLM sent a tool call that never receives a response. On the next iteration the message array is malformed (tool call with no corresponding tool result), which some providers reject or handle inconsistently. Even if not rejected, the model may loop until `MAX_ITERATIONS` with no signal that the tool is unknown.
**Fix:**

```typescript
if (tool) {
  // ... existing try/catch
} else {
  messages.push(
    new ToolMessage({
      tool_call_id: toolCall.id || `call_${Math.random()}`,
      content: `Error: Unknown tool '${toolCall.name}'.`,
      name: toolCall.name,
    }),
  );
}
```

### WR-04: `store` singleton exported from `tools/index.ts` is dead code / naming collision

**File:** `packages/sync-server/src/ai/tools/index.ts:32-44`
**Issue:** `InMemoryStore` is defined and an instance is exported as `store` from `tools/index.ts`. It is never imported or used anywhere in the codebase. `worker.ts` has its own separate `InMemoryStore` class and `store` instance that actually holds budget data. The exported `store` in `tools/index.ts` is dead code that also creates a misleading naming collision — a reader may believe budget data is stored here.
**Fix:** Remove the `InMemoryStore` class and `store` export from `tools/index.ts` entirely:

```typescript
// Remove lines 32-44:
// class InMemoryStore { ... }
// export const store = new InMemoryStore();
```

### WR-05: `suggest_rules_for_uncategorized` fetches ALL transactions via `context.send('query')` — no payee UUID resolution

**File:** `packages/sync-server/src/ai/tools/index.ts:119-178`
**Issue:** The function calls `context.send('query')` which returns every transaction in the budget. For large budgets this can be a very large in-memory payload passed to the agent context. More importantly, the function builds `payeeCategoryFreq` keyed by `payee_name` (a human-readable string), but `t.category` values are UUIDs. The `topCategoryId` is a raw UUID from the frequency map. It is resolved to `topCategoryName` via `categoryMap`, but `suggestedCategoryId` (the UUID) is also returned in the suggestion. If the LLM passes this UUID directly to `create_rule`, it may work correctly — but only if the category UUID is valid. If the `category` field on a transaction stores a UUID not present in the current category list (e.g. a deleted category), `topCategoryName` will be `null` and a misleading suggestion is silently returned. There is no guard for this case.
**Fix:** Filter out suggestions where `topCategoryId` is not in `categoryMap` (i.e. category has been deleted):

```typescript
const topCategoryId =
  Object.entries(freq)
    .filter(([catId]) => categoryMap[catId]) // only valid, existing categories
    .sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
```

---

## Info

### IN-01: `console.log` debug artifact in `get_uncategorized_transactions`

**File:** `packages/sync-server/src/ai/tools/index.ts:187-190`
**Issue:** A `console.log` statement logs every call with total and uncategorized counts. The project's ESLint config has `actual/prefer-logger-over-console` rule for `loot-core`, but this is `sync-server`. Regardless, raw `console.log` in a production tool path should be replaced with the project logger or removed.
**Fix:** Remove the log or replace with the project's `debug` logger (as used in `worker.ts`):

```typescript
import createDebug from 'debug';
const debug = createDebug('actual:ai-tools');

// Replace console.log with:
debug(
  '[tool:get_uncategorized_transactions] total:%d uncategorized:%d',
  all.length,
  uncategorized.length,
);
```

### IN-02: `list_rules` description in `prompts.ts` mentions a `type` filter parameter that does not exist

**File:** `packages/sync-server/src/ai/prompts.ts:31-34`
**Issue:** The system prompt entry for `list_accounts` says `Parameters: optional { type: "checking" | "savings" | "credit" | "investment" }` but `list_accounts` in `tools/index.ts` accepts no parameters. The schema in `agent.ts` (line 59) is `z.object({})`. This is a documentation-only discrepancy but will confuse the LLM into believing it can filter accounts by type, potentially causing the model to try a parameter that is silently ignored. (The `list_rules` entry itself is correct — this is about `list_accounts`.)
**Fix:** Update the system prompt to remove the fictional `type` parameter:

```
1. **list_accounts** — Lists all accounts with their balances.
   - Use when: user asks about accounts, balances, net worth.
   - Parameters: none
```

### IN-03: `get_transactions` tool schema includes `limit` parameter not consumed by the implementation

**File:** `packages/sync-server/src/ai/agent.ts:63-71` / `packages/sync-server/src/ai/tools/index.ts:203-225`
**Issue:** The `get_transactions` tool schema declares `limit: z.number().optional()` but `get_transactions` in `tools/index.ts` does not accept or use a `limit` parameter — it returns all filtered transactions. The LLM will be told it can limit results but the parameter is silently ignored.
**Fix:** Either implement the limit in the tool:

```typescript
export async function get_transactions(
  context: ToolContext,
  { accountId, startDate, endDate, limit }: { ... limit?: number },
) {
  // ...
  return redact(limit ? transactions.slice(0, limit) : transactions);
}
```

Or remove `limit` from the schema.

### IN-04: `toolCall.id` fallback uses `Math.random()` — non-deterministic and not a valid call ID format

**File:** `packages/sync-server/src/ai/agent.ts:202, 213`
**Issue:** `toolCall.id || `call\_${Math.random()}`\`` produces IDs like `call_0.7362...`. If `toolCall.id` is ever undefined (which should not happen with conforming providers but is a defensive path), the random float produces an ID that could collide with other calls in the same batch, and may not satisfy provider constraints on tool call ID format. Using a proper UUID or a counter would be safer.
**Fix:**

```typescript
import { v4 as uuidv4 } from 'uuid';

// Replace:
tool_call_id: toolCall.id || `call_${Math.random()}`,
// With:
tool_call_id: toolCall.id || `call_${uuidv4()}`,
```

---

_Reviewed: 2026-05-06T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
