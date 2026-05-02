---
plan: 16-02
phase: 16-backend-classify-endpoint
status: complete
completed: 2026-05-02
commits:
  - c0bfbf7b2
---

## What Was Built

**Task 1 — classify-prompt.ts with generateClassifyPrompt** (commit c0bfbf7b2)

Created `packages/sync-server/src/ai/classify-prompt.ts` exporting `generateClassifyPrompt`:

```typescript
generateClassifyPrompt(
  categoryGroups: CategoryGroupEntity[],
  transaction: TransactionEntity,
  payees: PayeeEntity[],
  rules: RuleEntity[],
): string
```

Produces prompts functionally identical to the actual-ai Handlebars template:

- Transaction details: absolute amount, Income/Outcome type, description (conditional), payee name (UUID→name resolved from payees array), date
- Category groups with GROUP: header and nested categories with IDs
- Optional rules section (rendered only when rules have a resolved category action)
- JSON-only response instructions matching the template exactly
- No web search section (hasWebSearchTool always false — section simply not rendered)

Includes `transformRulesToDescriptions` inlined (no external dependency):

- Finds category-set action per rule, resolves categoryName from groups
- Resolves payee UUID conditions to names
- Filters rules with no resolved categoryId

All 12 unit tests pass in `classify-prompt.test.ts`.

## Key Files

- `packages/sync-server/src/ai/classify-prompt.ts` — prompt generator
- `packages/sync-server/src/ai/classify-prompt.test.ts` — 12 unit tests

## Deviations

No deviations from plan. The implementation matches the plan specification exactly. No Handlebars dependency added.

## Self-Check: PASSED

- [x] `generateClassifyPrompt` exported from classify-prompt.ts
- [x] No Handlebars import
- [x] No web search section in output
- [x] All 12 tests pass
- [x] Prompt output functionally matches actual-ai template
- [x] TypeScript compiles without errors
