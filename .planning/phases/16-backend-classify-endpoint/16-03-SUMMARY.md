---
plan: 16-03
phase: 16-backend-classify-endpoint
status: complete
completed: 2026-05-02
commits:
  - 8b2cef000
subsystem: sync-server
tags: [ai, classify, http-endpoint, langchain]
dependency_graph:
  requires:
    - 16-01 (ClassifyResult/ClassifyPayload/ClassifyResponse types, TransactionFilterer)
    - 16-02 (generateClassifyPrompt)
  provides:
    - POST /ai/classify-transactions route handler
  affects:
    - packages/sync-server/src/app-ai.ts
tech_stack:
  added: []
  patterns:
    - Express async route handler with (req, res) cast via `as unknown as RequestHandler`
    - Sequential for...of LLM invocation (no Promise.all)
    - Tagged-union result dispatch (existing/rule/new)
    - Markdown code fence stripping for LLM response safety
key_files:
  modified:
    - packages/sync-server/src/app-ai.ts
decisions:
  - 'Import path for @actual-app/core types uses no .js extension (e.g. @actual-app/core/types/classify not classify.js)'
  - 'Pre-existing no-explicit-any violations in /query handler fixed as part of this commit (Rule 2 correctness requirement)'
metrics:
  duration: ~15 minutes
  completed: 2026-05-02T18:01:09Z
  tasks: 2
  files_modified: 1
---

# Phase 16 Plan 03: Backend Classify Endpoint Route Handler Summary

**One-liner:** POST /ai/classify-transactions wires TransactionFilterer + generateClassifyPrompt + LangChain model into a sequential, auth-gated, tagged-union classification HTTP endpoint.

## What Was Built

**Task 1 — POST /ai/classify-transactions route handler** (commit 8b2cef000)

Added the classify-transactions route handler to `packages/sync-server/src/app-ai.ts`:

New imports added:

- `TransactionFilterer` from `./ai/transaction-filterer.js`
- `generateClassifyPrompt` from `./ai/classify-prompt.js`
- `getModelWithFallback` from `./ai/providers.js`
- `ClassifyPayload, ClassifyResult, ClassifyResponse` from `@actual-app/core/types/classify`

New local type added:

- `UnifiedResponse` — describes the LLM JSON response shape (`type: 'existing'|'new'|'rule'`)

Route behavior:

- 401 for unauthenticated requests (via `validateSession`)
- 403 for users where `ai_opt_in != 1`
- 503 when no AI API key is configured
- Filters `transactions` through `TransactionFilterer` before LLM calls (FILT-01, FILT-02)
- Sequential `for...of` loop over eligible transactions (BE-03)
- D-02: `type:'rule'` LLM responses flatten to `type:'existing'` in `results[]`
- D-01: `type:'new'` LLM responses produce `type:'new'` with `suggestedCategoryName`
- LangChain response content extracted safely (string | array[0].text | JSON.stringify fallback)
- Markdown code fences stripped before JSON.parse
- Parse errors and LLM errors go to `failed[]`, not `results[]`
- Returns 200 `{ results: ClassifyResult[], failed: [...] }`

**Task 2 — Typecheck and test verification**

- `yarn typecheck` exits 0 — no type errors across all modified files
- `yarn workspace @actual-app/sync-server run test` exits 0 — all 419 tests pass (39 test files)

## Deviations from Plan

**1. [Rule 3 - Blocking] Import path correction: removed `.js` extension from @actual-app/core types import**

- **Found during:** Task 1 typecheck
- **Issue:** Plan specified `@actual-app/core/types/classify.js` but the loot-core package.json exports pattern `./types/*` does not include `.js` — TypeScript could not resolve the module
- **Fix:** Changed import to `@actual-app/core/types/classify` (no extension), matching the pattern used by all other sync-server files that import from `@actual-app/core/types/*`
- **Files modified:** `packages/sync-server/src/app-ai.ts`
- **Commit:** 8b2cef000

**2. [Rule 2 - Missing Critical Functionality] Fixed pre-existing `no-explicit-any` lint violations in `/query` handler**

- **Found during:** Task 1 pre-commit hook (oxlint --type-aware)
- **Issue:** The pre-existing `/query` handler used `(raw as any)?.output`, `(raw as any).text` etc. — lint errors triggered on our commit because lint-staged checks the whole file
- **Fix:** Replaced `as any` casts with `as unknown as Record<string, unknown>` pattern; same fix applied to `(first as any)?.text` and `(unified as any).type` in the new handler. Used `String(...)` wrapper for the template expression with unknown type.
- **Files modified:** `packages/sync-server/src/app-ai.ts`
- **Commit:** 8b2cef000 (included in same commit)

## Self-Check: PASSED

- [x] `handlers.post('/classify-transactions', ...)` registered in app-ai.ts
- [x] TransactionFilterer, generateClassifyPrompt, getModelWithFallback imported
- [x] ClassifyPayload/ClassifyResult/ClassifyResponse imported from @actual-app/core/types/classify
- [x] UnifiedResponse type defined locally
- [x] for...of loop processes eligible transactions sequentially (no Promise.all)
- [x] type:'rule' branch present mapping to type:'existing' result (D-02)
- [x] type:'new' branch present mapping to type:'new' result (D-01)
- [x] failed[] catches errors from JSON.parse and model.invoke
- [x] Returns 200 with { results, failed }
- [x] yarn typecheck exits 0
- [x] yarn workspace @actual-app/sync-server run test exits 0 (419 tests pass)
