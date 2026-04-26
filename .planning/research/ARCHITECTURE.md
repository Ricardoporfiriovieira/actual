# Architecture Research: pendingActions Integration

**Project:** v1.4 Agent Write-Back & Categorization
**Researched:** 2026-04-26

## Current Data Flow

```
Browser (AgentSidebar.tsx)
  |
  +- send('query', ...)          <- loot-core IPC, reads in-browser SQLite
  +- send('accounts-get')
  +- send('get-categories')
  +- send('payees-get')
        |
        v  enriched budgetData assembled in-browser
  fetch POST /ai/query  { query, budgetId, budgetData }
        |
        v  app-ai.ts:55
  aiWorkerManager.runQuery(userId, budgetId, query, { budgetData })
        |
        v  manager.ts  AIWorkerManager.runWithTimeout
  Worker: LOAD_BUDGET -> BUDGET_LOADED -> QUERY_AGENT
        |
        v  worker.ts:93
  agent.processQuery(query)  <- returns bare string
        |
        v  worker.ts:94
  postMessage({ type: 'QUERY_RESULT', result: string })
        |
        v  manager.ts:151  Promise resolves
        |
        v  app-ai.ts:61-74
  output string extracted via output/text/content chain, saved to history
  res.send({ response: output })
        |
        v  AgentSidebar.tsx:117-138
  data.response extracted as string -> setMessages(...)
```

**Critical discovery:** `tools/index.ts:82-138` — `categorize_transactions_auto` and `classify_transaction` already call `context.send('transaction-update', ...)`. That call hits worker.ts's `context.send` stub (lines 50-68), which has **no `transaction-update` case** and falls through to `return [] as any`. Write-back tools silently fail today. The `pendingActions` pattern is the correct fix.

## Proposed Data Flow

```
Browser (AgentSidebar.tsx)
  |  ... same budget fetch as today ...
  |
  fetch POST /ai/query  { query, budgetId, budgetData }
        |
        v  app-ai.ts
  aiWorkerManager.runQuery(...)
        |
        v  manager.ts  (unchanged)
  Worker: ActionCollector created per-query
          agent.processQuery(query, collector)
             |  write-back tools: collector.add(action)
             returns AgentQueryResult { response: string, pendingActions: [...] }
        |
        v  worker.ts: postMessage { type: 'QUERY_RESULT', result: AgentQueryResult }
        |
        v  manager.ts: Promise<AgentQueryResult>
        |
        v  app-ai.ts: extract output AND pendingActions
  res.send({ response: output, pendingActions })
        |
        v  AgentSidebar.tsx
  const { response, pendingActions = [] } = data
  setMessages(...)                          <- show text immediately
  for (const action of pendingActions) {    <- then apply mutations
    await applyPendingAction(action)        <- calls loot-core send()
  }
```

## PendingAction Type Definition

New file: `packages/loot-core/src/types/ai-actions.ts`

```typescript
export type CategorizeTransactionAction = {
  type: 'categorize_transaction';
  transactionId: string;
  categoryId: string;
};

export type CreateRuleAction = {
  type: 'create_rule';
  rule: {
    stage: 'pre' | null | 'post';
    conditionsOp: 'and' | 'or';
    conditions: Array<{
      field: string;
      op: string;
      value: string;
      type: string;
    }>;
    actions: Array<{ op: string; field: string; value: string; type: string }>;
  };
};

export type PendingAction = CategorizeTransactionAction | CreateRuleAction;

export type AgentQueryResult = {
  response: string;
  pendingActions: PendingAction[];
};
```

Discriminated union — TypeScript errors on unhandled cases with `never` exhaustive check.

## ActionCollector Design

New file: `packages/sync-server/src/ai/action-collector.ts`

```typescript
import type { PendingAction } from '@actual-app/core/types/ai-actions';

export class ActionCollector {
  private actions: PendingAction[] = [];
  add(action: PendingAction): void {
    this.actions.push(action);
  }
  flush(): PendingAction[] {
    return [...this.actions];
  }
}
```

`ToolContext` gains `collector?: ActionCollector`. Write-back tools call `context.collector?.add(...)` and drop the no-op `context.send('transaction-update', ...)` stub calls.

**Collector must be per-query** (created in `QUERY_AGENT` handler at worker.ts:92) — the agent instance is created once at module load, so instance-level state bleeds across queries.

## Change Points

| File                                                              | Change Type | What Changes                                                                                |
| ----------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `packages/loot-core/src/types/ai-actions.ts`                      | NEW         | `PendingAction` union, `AgentQueryResult`                                                   |
| `packages/sync-server/src/ai/action-collector.ts`                 | NEW         | `ActionCollector` class                                                                     |
| `packages/sync-server/src/ai/tools/index.ts`                      | MODIFIED    | `ToolContext` gains `collector`; write-back tools use `collector.add()`                     |
| `packages/sync-server/src/ai/agent.ts`                            | MODIFIED    | `processQuery()` accepts `ActionCollector`; return type becomes `Promise<AgentQueryResult>` |
| `packages/sync-server/src/ai/worker.ts`                           | MODIFIED    | `QUERY_AGENT` handler: create `ActionCollector` per-query; post `AgentQueryResult`          |
| `packages/sync-server/src/ai/manager.ts`                          | MODIFIED    | `WorkerResponse` typed with `AgentQueryResult`; `runQuery()` → `Promise<AgentQueryResult>`  |
| `packages/sync-server/src/app-ai.ts`                              | MODIFIED    | Extract both `output` and `pendingActions`; include in `res.send()`                         |
| `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` | MODIFIED    | Destructure `pendingActions`; implement `applyPendingAction()`                              |

## Recommended Build Order

1. `ai-actions.ts` — types only; `yarn typecheck`
2. `action-collector.ts` — new class
3. `tools/index.ts` — extend `ToolContext`, fix write-back tools
4. `agent.ts` — accept collector, return `AgentQueryResult`
5. `worker.ts` — per-query collector, updated message type
6. `manager.ts` — tighten return types
7. `app-ai.ts` — update response normalization, include `pendingActions`
8. `AgentSidebar.tsx` — consume `pendingActions`, implement `applyPendingAction()`

## Risks & Integration Notes

- **Collector lifetime (critical):** Must be per-query, not per-agent. Agent lives across queries.
- **app-ai.ts normalization:** Current `output/text/content` chain will stringify `AgentQueryResult` as JSON if not updated. Fix: detect `typeof raw?.response === 'string'` first.
- **Action errors must not block message display:** Each `applyPendingAction` in independent try/catch.
- **No confirmation UX in this design:** Automatic application. Acceptable if system prompt constrains scope. Confirmation UI is v1.5.
- **E2EE preserved by construction:** Worker's `context.send` stub no-ops on `transaction-update`. All mutations in browser.
- **`AgentSidebar.tsx` already imports `send`** (line 7) — no new import needed.
