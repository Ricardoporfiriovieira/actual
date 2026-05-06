# Phase 23: Rule Management Tools - Pattern Map

**Mapped:** 2026-05-06
**Files analyzed:** 3 (new/modified)
**Analogs found:** 3 / 3

## File Classification

| New/Modified File                            | Role                     | Data Flow                                             | Closest Analog                          | Match Quality |
| -------------------------------------------- | ------------------------ | ----------------------------------------------------- | --------------------------------------- | ------------- |
| `packages/sync-server/src/ai/tools/index.ts` | tool functions (service) | request-response (read) + event-driven (queue action) | existing tool functions in same file    | exact         |
| `packages/sync-server/src/ai/agent.ts`       | orchestrator             | request-response                                      | same file (extend existing tools array) | exact         |
| `packages/sync-server/src/ai/prompts.ts`     | config/prompt            | n/a                                                   | same file (extend systemPrompt string)  | exact         |

---

## Pattern Assignments

### `packages/sync-server/src/ai/tools/index.ts` — 4 new tool functions

**Analog:** existing tool functions in `packages/sync-server/src/ai/tools/index.ts`

#### Imports pattern (lines 1-9)

All tools share the same import block. The four new tools add `ActionCollector` and the rule type imports. Pattern to copy:

```typescript
import type { Handlers } from '@actual-app/core/types/handlers';
import type {
  NewRuleEntity,
  RuleActionEntity,
  RuleEntity,
} from '@actual-app/core/types/models/rule';

import { ActionCollector } from '../action-collector.js';
import { redact } from './redaction-config.js';
```

The `ToolContext` type (lines 5-10) is already declared in the file:

```typescript
export type ToolContext = {
  send: <K extends keyof Handlers, T extends Handlers[K]>(
    name: K,
    args?: Parameters<T>[0],
  ) => Promise<Awaited<ReturnType<T>>>;
};
```

**D-19 (collector wiring):** The `ActionCollector` is instantiated **per-query** inside `processQuery()` in agent.ts (line 90: `const collector = new ActionCollector()`). The `create_rule` and `update_rule` tools receive it as a second positional parameter rather than through `ToolContext` (same pattern as `classify_transaction` which only takes `context` + a params object). The planner must decide whether to add `collector` to `ToolContext` or pass it as a third argument. The existing `classify_transaction` does NOT use a collector (it calls `context.send` directly), so passing `collector` as a distinct parameter is the cleanest extension.

#### Read-only tool pattern — `list_accounts` analog (lines 56-59)

`list_rules` and `suggest_rules_for_uncategorized` are read-only: they call `context.send` and return a `redact()`-wrapped result.

```typescript
export async function list_accounts(context: ToolContext) {
  const accounts = (await context.send('accounts-get')) as unknown[];
  return redact(accounts);
}
```

For `list_rules`, the call is:

```typescript
const rules = (await context.send('rules-get')) as RuleEntity[];
```

The `'rules-get'` case in `worker.ts` (line 79) returns `budgetData.rules` directly.

#### UUID resolution pattern

The worker's `context.send` switch provides:

- `'get-categories'` → `{ list: CategoryEntity[] }` (worker.ts line 75)
- `'query'` → `{ data: TransactionEntity[] }` enriched with `payee_name` (already resolved by AgentSidebar before sending to server)
- `'rules-get'` → `RuleEntity[]`

There is **no `payees-get` case** in the worker switch (worker.ts lines 71-83). Payee name resolution must use `budgetData.transactions[].payee_name` (already enriched) or be deferred. For `list_rules`, when a condition/action value is a UUID that cannot be resolved, the fallback is to show `[uuid]` per the discretion note in CONTEXT.md.

To resolve category UUIDs in rule conditions/actions, call `context.send('get-categories')` and build a lookup map:

```typescript
const { list: categories } = (await context.send('get-categories')) as {
  list: Array<{ id: string; name: string }>;
};
const categoryMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
```

#### Error return pattern — structured `{ error: string }` object

From CONTEXT.md D-11, D-15: validation errors return a plain object (not a thrown exception) so the LLM can read the error and self-correct. This aligns with how the worker error path works (worker.ts line 121: `send({ type: 'ERROR', error: String(err) })`). The tool itself returns an object:

```typescript
return {
  error: `Unknown payee: "${name}". Use list_rules or list_accounts to see available values.`,
};
```

This is consistent with the `addRule` server function pattern (rules/app.ts line 109: `return { error };`) which also returns a structured error object rather than throwing.

#### Action-queuing tool pattern — `create_rule` and `update_rule`

These two tools queue a `PendingAction` via `collector.add()`. The `ActionCollector` interface (action-collector.ts lines 6-8):

```typescript
add(action: PendingAction): void {
  this.actions.push(action);
}
```

The `PendingAction` union already includes `CreateRuleAction` and `UpdateRuleAction` (ai-actions.ts lines 13-29):

```typescript
export type CreateRuleAction = {
  type: 'create_rule';
  rule: NewRuleEntity;
};

export type UpdateRuleAction = {
  type: 'update_rule';
  ruleId: string;
  actions: RuleActionEntity[];
};
```

Tool function signature pattern (matching `classify_transaction` which also takes context + params):

```typescript
export async function create_rule(
  context: ToolContext,
  collector: ActionCollector,
  {
    stage,
    conditionsOp,
    conditions,
    actions,
  }: {
    stage: 'pre' | null | 'post';
    conditionsOp: 'and' | 'or';
    conditions: Array<{ field: string; op: string; value: unknown }>;
    actions: Array<{ op: string; field?: string; value?: unknown }>;
  },
) {
  // validate UUIDs in conditions/actions against budgetData via context.send(...)
  // then:
  collector.add({
    type: 'create_rule',
    rule: { stage, conditionsOp, conditions, actions } as NewRuleEntity,
  });
  return { success: true, queued: 'create_rule' };
}
```

```typescript
export async function update_rule(
  context: ToolContext,
  collector: ActionCollector,
  { ruleId, actions }: { ruleId: string; actions: RuleActionEntity[] },
) {
  const rules = (await context.send('rules-get')) as RuleEntity[];
  const existing = rules.find(r => r.id === ruleId);
  if (!existing) {
    return {
      error: `Rule not found: "${ruleId}". Use list_rules to see available rules.`,
    };
  }
  collector.add({ type: 'update_rule', ruleId, actions });
  return { success: true, queued: 'update_rule' };
}
```

#### `suggest_rules_for_uncategorized` — grouping pattern

The existing `get_uncategorized_transactions` (lines 61-81) fetches all transactions and filters client-side:

```typescript
export async function get_uncategorized_transactions(context: ToolContext) {
  const allData = (await context.send('query')) as { data: RawTransaction[] };
  const all = allData.data;
  const uncategorized = all.filter(
    (t: RawTransaction) => !t.category || t.category_name === null,
  );
  return redact({
    count: uncategorized.length,
    transactionIds: uncategorized.map((t: RawTransaction) => t.id),
    sample: uncategorized.slice(0, 10).map((t: RawTransaction) => ({
      id: t.id,
      date: t.date,
      amount: t.amount,
      payee_name: t.payee_name,
      account: t.account,
    })),
  });
}
```

`suggest_rules_for_uncategorized` extends this: fetch all transactions (including categorized ones for frequency inference), group by `payee_name`, infer the most common `category` for that payee across ALL transactions. Return capped at 10 suggestions.

---

### `packages/sync-server/src/ai/agent.ts` — register 4 new tools

**Analog:** existing tool registrations in `packages/sync-server/src/ai/agent.ts` lines 40-84

#### Tool registration pattern (lines 41-83)

Each tool is a `new DynamicStructuredTool({ name, description, schema, func })`:

```typescript
new DynamicStructuredTool({
  name: 'get_uncategorized_transactions',
  description:
    'Returns the count and IDs of all uncategorized transactions, plus a 10-item sample with date/amount/payee. Use `count` to answer "how many" questions and `transactionIds` when classifying transactions.',
  schema: z.object({}),
  func: () => get_uncategorized_transactions(context),
}),
```

For tools that take parameters (e.g., `get_transactions`):

```typescript
new DynamicStructuredTool({
  name: 'get_transactions',
  description: 'Retrieve transactions.',
  schema: z.object({
    accountId: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    limit: z.number().optional(),
  }),
  func: input => get_transactions(context, input),
}),
```

For `create_rule` and `update_rule`, `collector` is captured by closure from `processQuery()` scope (line 90: `const collector = new ActionCollector()`). The `func` passes it as the second argument:

```typescript
new DynamicStructuredTool({
  name: 'create_rule',
  description: 'Queue a new rule for user confirmation. Always call list_rules first to check for duplicates.',
  schema: z.object({
    stage: z.enum(['pre', 'post']).nullable(),
    conditionsOp: z.enum(['and', 'or']),
    conditions: z.array(z.object({ field: z.string(), op: z.string(), value: z.unknown() })),
    actions: z.array(z.object({ op: z.string(), field: z.string().optional(), value: z.unknown().optional() })),
  }),
  func: input => create_rule(context, collector, input),
}),
```

**Collector scope:** `collector` is declared at the top of `processQuery()` (line 90). The tool array is built inside `createAgent()` closure but `processQuery` is defined after. Since `collector` is per-query, tools that use it (`create_rule`, `update_rule`) must be constructed **inside** `processQuery()` or receive `collector` via closure. The current architecture builds `tools` once in `createAgent()` — so the clean fix is to move `create_rule`/`update_rule` tool construction into `processQuery()` where `collector` is in scope, or pass collector via a ref pattern.

**Imports to add** (lines 17-22 of agent.ts):

```typescript
import {
  classify_transaction,
  create_rule,
  get_budget_summary,
  get_transactions,
  get_uncategorized_transactions,
  list_accounts,
  list_rules,
  suggest_rules_for_uncategorized,
  update_rule,
} from './tools/index.js';
```

---

### `packages/sync-server/src/ai/prompts.ts` — extend systemPrompt

**Analog:** existing `systemPrompt` string in `packages/sync-server/src/ai/prompts.ts` lines 1-63

#### Prompt structure pattern (lines 1-63)

The prompt uses markdown `##` sections: `## DATA FORMAT`, `## AVAILABLE TOOLS`, `## HOW TO ANSWER COMMON QUESTIONS`, `## BEHAVIOR RULES`. Each tool in `## AVAILABLE TOOLS` lists: name, description, when to use, parameters.

```typescript
export const systemPrompt = `You are a helpful AI financial assistant...

## DATA FORMAT
...

## AVAILABLE TOOLS
...
5. **list_rules** — Lists all existing rules with human-readable conditions and actions.
   - Use when: user asks to see rules, before creating a rule (check for duplicates), or when suggesting rule management.
   - Parameters: none
   ...

## RULE MANAGEMENT
...

## HOW TO ANSWER COMMON QUESTIONS
...
**"Mostre todas as minhas rules"**
→ Call list_rules.
...

## BEHAVIOR RULES
...`;
```

New `## RULE MANAGEMENT` section content (from CONTEXT.md D-17 and specifics):

```
## RULE MANAGEMENT

Rules automatically categorize or rename transactions as they are imported.

**Workflow:**
1. Always call list_rules first to check for existing duplicates before creating a new rule.
2. Explain the proposed rule in plain language before calling create_rule.
3. create_rule and update_rule only queue the action — they do NOT apply it immediately. The user sees a confirmation strip and must approve.
4. After queuing, confirm what was queued: "Vou criar uma rule que categoriza 'Netflix' como Entretenimento. Confirme acima para aplicar."

**Stage guidance:**
- Categorization rules → stage: null (runs at import time)
- Payee rename → stage: "pre" (runs before categorization)

**Condition guidance:**
- Known fixed payees → op: "is", field: "payee"
- Variable-suffix payees (e.g., "AMAZON.COM*XXXXXX") → op: "contains", field: "imported_payee"

**UUID rule:**
- Never show raw UUIDs to the user. list_rules resolves all UUIDs to names before returning.
- When creating a rule, always look up the correct payee ID or category ID by name before calling create_rule.

**Example questions (PT-BR):**
- "Crie uma rule para categorizar Netflix como Entretenimento"
- "Quais payees eu tenho sem rule de categorização?"
- "Edite a rule do Spotify para usar a categoria 'Assinaturas'"
- "Mostre todas as minhas rules"
```

---

## Shared Patterns

### `redact()` wrapper

**Source:** `packages/sync-server/src/ai/redaction-config.ts`
**Apply to:** All four new tool return values

Every tool return value is wrapped in `redact()`. This is a pass-through at present but may strip sensitive fields in future. Copy the pattern from `list_accounts` (tools/index.ts line 59):

```typescript
return redact(/* result object */);
```

### Structured error return (not thrown)

**Source:** `packages/loot-core/src/server/rules/app.ts` lines 109, 120
**Apply to:** `create_rule`, `update_rule` (validation failure path)

```typescript
return { error: 'Human-readable message here.' };
```

The LLM reads this as a tool response and self-corrects. Do not throw — thrown errors become `ToolMessage` content starting with `"Error:"` (agent.ts lines 120-127) and are harder for the model to parse structurally.

### `context.send('rules-get')` call site

**Source:** `packages/sync-server/src/ai/worker.ts` line 79
**Apply to:** `list_rules`, `update_rule` (validation step)

```typescript
case 'rules-get':
  return budgetData.rules as any;
```

The return type is `RuleEntity[]` (worker already populated via `LOAD_BUDGET` message).

### `context.send('get-categories')` call site

**Source:** `packages/sync-server/src/ai/worker.ts` line 75
**Apply to:** `list_rules` (UUID resolution for category values in rule conditions/actions)

```typescript
case 'get-categories':
  return { list: budgetData.categories } as any;
```

---

## No Analog Found

None. All three files have direct analogs in the existing codebase.

---

## Architecture Note: Payees in BudgetPayload

`BudgetPayload` in `worker.ts` (line 14-19) only declares `transactions`, `accounts`, `categories`, `rules`. However `manager.ts` default (lines 58-65) and `AgentSidebar.tsx` (line 130-137) both include `payees` and `accountBalances` in the data sent to the worker. The transactions are enriched with `payee_name` (a string) before being shipped from AgentSidebar.

**For `list_rules` UUID resolution of payee values in rule conditions:** Rule conditions with `field: 'payee'` store a payee UUID as the value. To resolve it, the tool can scan the enriched `budgetData.transactions` for a transaction with `payee === uuid` and read its `payee_name`, OR the planner should add a `'payees-get'` case to the worker switch and expand `BudgetPayload` to include payees. The CONTEXT.md fallback (D-75 discretion: show `[uuid]` if unresolvable) covers the edge case.

---

## Metadata

**Analog search scope:** `packages/sync-server/src/ai/`, `packages/loot-core/src/types/models/`, `packages/loot-core/src/server/rules/`, `packages/desktop-client/src/components/`
**Files scanned:** 10
**Pattern extraction date:** 2026-05-06
