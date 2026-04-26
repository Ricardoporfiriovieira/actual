# Features Research: Rule Engine & Categorization

**Project:** v1.4 Agent Write-Back & Categorization
**Researched:** 2026-04-26

## Rule Structure

Source: `packages/loot-core/src/types/models/rule.ts`

```typescript
type NewRuleEntity = {
  stage: 'pre' | null | 'post';
  conditionsOp: 'or' | 'and';
  conditions: RuleConditionEntity[];
  actions: RuleActionEntity[];
};
type RuleEntity = { id: string } & NewRuleEntity;
```

| Field           | Description                                               |
| --------------- | --------------------------------------------------------- |
| `stage: null`   | Category rules — always use this for agent categorization |
| `stage: 'pre'`  | Rename rules (always run first) — NOT for categories      |
| `stage: 'post'` | Override rules (always run last)                          |
| `conditionsOp`  | `'and'` for typical payee→category rules                  |

## Condition Operators

| Op               | Meaning                               | Notes                                              |
| ---------------- | ------------------------------------- | -------------------------------------------------- |
| `is`             | Exact equality                        | UUIDs for `id` fields; case-insensitive strings    |
| `isNot`          | Exact inequality                      |                                                    |
| `contains`       | Substring match                       | For `id` fields, searches referenced table `.name` |
| `doesNotContain` | Substring non-match                   |                                                    |
| `matches`        | Regex test                            |                                                    |
| `oneOf`          | Value in array                        |                                                    |
| `notOneOf`       | Value not in array                    |                                                    |
| `isapprox`       | Approx (±7.5% amounts, ±2 days dates) |                                                    |

**For payee→category rules:** use `{ field: 'payee', op: 'is', value: '<payee-uuid>', type: 'id' }`

## Action Types

| Op                   | Effect             | Notes                                |
| -------------------- | ------------------ | ------------------------------------ |
| `set`                | Set field to value | **Use this for category assignment** |
| `prepend-notes`      | Prepend to notes   |                                      |
| `append-notes`       | Append to notes    |                                      |
| `delete-transaction` | Soft-delete        |                                      |
| `set-split-amount`   | Set split amount   | Advanced                             |
| `link-schedule`      | Attach schedule    |                                      |

**Canonical category action:** `{ op: 'set', field: 'category', value: '<category-uuid>' }`

## Rule Application Timing

| Trigger                                              | Scope                             | Notes                                           |
| ---------------------------------------------------- | --------------------------------- | ----------------------------------------------- |
| Bank sync / file import                              | Every new transaction (auto)      | `runRules()` called before write                |
| `rule-apply-actions` (manual)                        | Selected historical transactions  | **Agent should use this after creating a rule** |
| `rules-run` (preview)                                | Single transaction                | Dry-run                                         |
| `learnCategories: true` on `batchUpdateTransactions` | Auto-infers rules from user edits | Default false; only on YNAB import              |

**Key insight:** After creating a rule, the agent can apply it to existing uncategorized transactions via `send('rule-apply-actions', { transactions: [...], actions: [{ op: 'set', field: 'category', value: uuid }] })`.

## Table Stakes

| Feature                              | Why Required                            | Implementation                                                                    |
| ------------------------------------ | --------------------------------------- | --------------------------------------------------------------------------------- |
| Fix `get_uncategorized_transactions` | Read is broken                          | Filter: `t.category === null \|\| t.category === undefined`                       |
| `apply_category_to_transaction`      | Core value                              | `pendingActions: [{ type: 'categorize_transaction', transactionId, categoryId }]` |
| `create_categorization_rule`         | Persistent automation                   | `pendingActions: [{ type: 'create_rule', rule: {...} }]`                          |
| UUID resolution (payee + category)   | Rules store UUIDs — names fail silently | Resolve from in-memory `budgetData` before queuing                                |
| User confirmation before mutations   | Safety                                  | System prompt instruction + frontend modal                                        |

## Differentiators

| Feature                         | Value                                       | Complexity                                        |
| ------------------------------- | ------------------------------------------- | ------------------------------------------------- |
| Batch historical categorization | Apply rule to past transactions immediately | Low — `rule-apply-actions` after `rule-add`       |
| Duplicate rule detection        | Avoid creating duplicate rules              | Low — `getRulesForPayee()` check                  |
| `imported_payee` matching       | Robust bank name matching for Pluggy        | Low — `field: 'imported_payee'`, `op: 'contains'` |

## Anti-Features to Avoid

- **Passing names instead of UUIDs** — fails silently
- **Using `stage: 'pre'`** for category rules — misfire risk
- **Creating duplicate rules** without checking first
- **Emitting raw rule JSON as chat text** — confusing UX
- **Categorizing without confirmation** — destructive if LLM hallucinates
