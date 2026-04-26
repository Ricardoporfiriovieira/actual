# Stack Research: Agent Write-Back APIs

**Project:** v1.4 Agent Write-Back & Categorization
**Researched:** 2026-04-26

## Transaction Update

- **Message name:** `transaction-update`
- **Handler location:** `packages/loot-core/src/server/transactions/app.ts:59`
- **Payload:** Partial `TransactionEntity` with required `id`

```typescript
// Minimal categorization payload:
{
  id: string;
  category: string | null;
}

// Full TransactionEntity (relevant fields):
type TransactionEntity = {
  id: string;
  account: string; // AccountEntity id
  category?: string; // CategoryEntity id — null = uncategorized
  amount: number; // integer cents, negative = expense
  payee?: string | null; // PayeeEntity id
  date: string; // YYYY-MM-DD
  // ...
};
```

- Internally calls `batchUpdateTransactions({ updated: [transaction] })` — CRDT merge semantics, only updates present fields
- For bulk updates (many transactions): prefer `transactions-batch-update` with `{ updated: [...] }` — more efficient for CRDT sync
- **learnCategories:** `transaction-update` uses `learnCategories: false` by default — correct for agent write-back (agent creates explicit rules separately)

## Rule Creation

- **Message name:** `rule-add`
- **Handler location:** `packages/loot-core/src/server/rules/app.ts:105`
- **Returns:** `RuleEntity` on success, `{ error: { conditionErrors, actionErrors } }` on validation failure — always check for `error` key

```typescript
type NewRuleEntity = {
  stage: 'pre' | null | 'post'; // null = normal priority
  conditionsOp: 'or' | 'and';
  conditions: RuleConditionEntity[];
  actions: RuleActionEntity[];
};

// Minimal payee → category rule:
const rule: NewRuleEntity = {
  stage: null,
  conditionsOp: 'and',
  conditions: [
    {
      field: 'payee',
      op: 'is',
      value: '<payee-uuid>', // MUST be a UUID, not a name
      type: 'id',
    },
  ],
  actions: [
    {
      op: 'set',
      field: 'category',
      value: '<category-uuid>',
      type: 'id',
    },
  ],
};
```

**Condition operators for `payee` field:** `is | isNot | oneOf | notOneOf | contains | doesNotContain | matches`

**Action operators:** `set | set-split-amount | link-schedule | prepend-notes | append-notes | delete-transaction`

**Usage in codebase:** `packages/desktop-client/src/components/rules/RuleEditor.tsx:1265` (canonical `send('rule-add', rule)` example)

## PendingActions Pattern

**No existing pattern found.** Zero usage of `pendingActions`, `PendingAction`, or `pending_actions` in `packages/`. Must be designed from scratch.

**Recommended type** (new file `packages/loot-core/src/types/ai-actions.ts`):

```typescript
export type CategorizeTransactionAction = {
  type: 'categorize_transaction';
  transactionId: string;
  categoryId: string;
};

export type CreateRuleAction = {
  type: 'create_rule';
  rule: Omit<RuleEntity, 'id'>;
};

export type PendingAction = CategorizeTransactionAction | CreateRuleAction;

export type AgentQueryResult = {
  response: string;
  pendingActions: PendingAction[];
};
```

**Frontend execution** (`AgentSidebar.tsx` — `send` is already imported at line 7):

```typescript
for (const action of pendingActions) {
  if (action.type === 'categorize_transaction') {
    await send('transaction-update', {
      id: action.transactionId,
      category: action.categoryId,
    });
  } else if (action.type === 'create_rule') {
    await send('rule-add', action.rule);
  }
}
```

## Gotchas

- **Worker `context.send` is a stub that no-ops on mutations.** `tools/index.ts` lines 85 and 133 already call `context.send('transaction-update', ...)` — these silently do nothing. The pendingActions pattern replaces these with `context.collector?.add(...)`.
- **Rule `payee` condition value must be a UUID.** Frontend `budgetData.payees` contains full payee objects with IDs — resolve name → UUID before queueing the action.
- **`transactions-batch-update` vs `transaction-update`:** Use batch for bulk operations (many transactions at once), single for one-at-a-time confirmation flows.
- **Amount encoding:** Integer cents, negative for expenses. `budgetData` transactions include `amount_formatted` for display but raw `amount` is what's stored.
