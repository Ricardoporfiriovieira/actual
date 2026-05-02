---
plan: 16-01
phase: 16-backend-classify-endpoint
status: complete
completed: 2026-05-02
commits:
  - 2a7d61bcb
  - d64ccb818
---

## What Was Built

**Task 1 — classify.ts types in loot-core** (commit 2a7d61bcb)

Created `packages/loot-core/src/types/classify.ts` with three shared type exports:

- `ClassifyResult` — discriminated union with `type: 'existing'` (categoryId, categoryName) and `type: 'new'` (suggestedCategoryName) variants
- `ClassifyPayload` — request body type with transactions, categoryGroups, payees, rules (no accounts field per SC-1)
- `ClassifyResponse` — response shape wrapping results[] and failed[]

**Task 2 — TransactionFilterer class** (commit d64ccb818)

Created `packages/sync-server/src/ai/transaction-filterer.ts` with `TransactionFilterer` class:

- `filter(transactions: TransactionEntity[]): TransactionEntity[]` — no accounts parameter
- FILT-01: excludes transfers, starting-balance entries, no-payee transactions, parent splits
- FILT-02: excludes transactions whose notes contain '#actual-ai-miss'
- No off-budget account filter — omitted per SC-1 (no accounts in ClassifyPayload)

All 11 unit tests pass in `transaction-filterer.test.ts`.

## Key Files

- `packages/loot-core/src/types/classify.ts` — shared type contracts
- `packages/sync-server/src/ai/transaction-filterer.ts` — eligibility filter class
- `packages/sync-server/src/ai/transaction-filterer.test.ts` — 11 unit tests

## Deviations

**Type fix**: Test files used `null` for `category` and `transfer_id` fields typed as `string | undefined` in TransactionEntity. Fixed to use `undefined` to match the actual type definition.

**Type predicate fix**: The `transformRulesToDescriptions` filter in classify-prompt.ts used an explicit type predicate `(r): r is RuleDescription => r !== null` which TypeScript 5.5 rejected. Removed the predicate — TypeScript 5.5 infers the narrowed type automatically via the new inferred type predicates feature.

## Self-Check: PASSED

- [x] `packages/loot-core/src/types/classify.ts` exports ClassifyResult, ClassifyPayload, ClassifyResponse
- [x] ClassifyResult is a discriminated union with 'existing' and 'new' variants
- [x] ClassifyPayload has no 'accounts' field
- [x] TransactionFilterer.filter() takes only TransactionEntity[] (no accounts param)
- [x] All 11 tests pass
- [x] TypeScript compiles without errors
