# Phase 7: Worker Fix & Budget Data Tools - Context

**Gathered:** 2026-04-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace the placeholder stubs in `worker.ts` (`LOAD_BUDGET` + `QUERY_AGENT`) with a real data-loading and agent-invocation implementation. The tools in `tools/index.ts` already exist with the correct signatures — they just need a live `ToolContext` backed by real budget data.

The core deliverable is a `/ai/query` endpoint that processes genuine budget data and returns a real LangChain agent response.

</domain>

<decisions>
## Implementation Decisions

### Architecture: Budget Data Access (E2EE Solution)

- **D-01: Client-side data fetch, not server-side file loading.** The frontend fetches budget data locally using `send()` (loot-core client-side) and includes the data snapshot in the `/ai/query` request body. The sync-server never opens the budget file — it only processes the data it receives. This completely avoids the E2EE problem identified in GAPS.md.

- **D-02: Full snapshot payload.** The frontend sends three data collections with each query:
  - Transactions: last 90 days (covers "last month", "this quarter" queries without oversized payloads)
  - Accounts: all accounts with balances and metadata
  - Categories: all categories

- **D-03: In-memory query in the worker.** The worker receives the payload, builds a lightweight in-memory store, and tools (`get_budget_summary`, `list_accounts`, `get_transactions`) filter and query it locally. No loot-core initialization required on the server side. The `ToolContext.send()` interface is replaced (or adapted) to query in-memory data.

### Worker Message Protocol

- **D-04: Carry forward the READY → LOAD_BUDGET → BUDGET_LOADED → QUERY_AGENT protocol.** The manager's message-passing sequence in `manager.ts` remains intact. `LOAD_BUDGET` now loads the data payload into the worker's in-memory store rather than opening a budget file. The manager passes the payload in the `LOAD_BUDGET` message (or via `workerData`) — planner decides the exact passing mechanism.

### Error Handling (WORKER-02)

- **D-05: Single descriptive error message.** When budget loading or query processing fails, the worker sends `{ type: 'ERROR', error: string }` with a descriptive message explaining what failed. No typed error codes for v1.2. The existing `app-ai.ts` pattern (`{ status: 'error', reason: 'internal-error', detail: String(err) }`) is sufficient.

### Unchanged Decisions (from Phase 4)

- Fresh worker per request (D-03 from Phase 4) — isolation still required
- High-level API only — no raw SQL from LLM (D-04 from Phase 4)
- Encrypted key storage for LLM provider keys (D-08 from Phase 4)
- Self-correction retry (max 1 retry) in agent.ts already implemented

### Claude's Discretion

- Exact mechanism for passing the budget payload to the worker (workerData at init vs. in the `LOAD_BUDGET` message body)
- Whether to rename `LOAD_BUDGET` to `LOAD_PAYLOAD` in the message protocol or keep the name for stability
- Internal shape of the in-memory store (Map, plain object, etc.)
- How `ToolContext` is adapted to query in-memory data (wrapper function vs. new interface)

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Core Worker Files

- `packages/sync-server/src/ai/worker.ts` — Current placeholder implementation to replace
- `packages/sync-server/src/ai/manager.ts` — Worker message protocol (do not break this interface)
- `packages/sync-server/src/ai/agent.ts` — LangChain agent (`createAgent`, `processQuery`) to wire into worker
- `packages/sync-server/src/ai/tools/index.ts` — Tool implementations (`get_budget_summary`, `list_accounts`, `get_transactions`, `classify_transaction`) using `ToolContext`
- `packages/sync-server/src/ai/tools/definitions.ts` — Zod schemas for tool inputs
- `packages/sync-server/src/ai/tools/redaction-config.ts` — Redaction applied to all tool outputs
- `packages/sync-server/src/app-ai.ts` — `/ai/query` endpoint — needs updating to pass payload through

### Prior Phase Context

- `.planning/phases/04-ai-backend-foundation/04-CONTEXT.md` — Locked architecture decisions (D-01 through D-10)
- `.planning/phases/04-ai-backend-foundation/GAPS.md` — Identifies E2EE as critical blocker (Gap #6) — now resolved by D-01

### Project Docs

- `.planning/REQUIREMENTS.md` — WORKER-01, WORKER-02, DATA-01, DATA-02
- `.planning/ROADMAP.md` — Phase 7 success criteria

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `agent.ts` — `createAgent(context, googleApiKey, anthropicApiKey)` is ready. It expects a `ToolContext` and returns `{ processQuery(input: string) }`. Just needs a real context.
- `tools/index.ts` — All four tools implemented. Interface is `(context: ToolContext, params) => Promise<unknown>`. Replace `context.send()` with in-memory lookups.
- `manager.ts` — Message protocol is complete and tested. `runQuery(userId, budgetId, query)` signature needs a `budgetData` parameter added.
- `providers.ts` — LLM provider setup with Gemini/Claude fallback already done.
- `history-service.ts` — History persistence already integrated in `app-ai.ts`.

### Established Patterns

- Worker message pattern: `WorkerMessage` and `WorkerResponse` union types in `worker.ts`. Add new message variant (or extend `LOAD_BUDGET`) following the same `type` discriminant pattern.
- Error propagation: all worker errors send `{ type: 'ERROR', error: string }` — manager converts to `new Error(message.error)`.
- Redaction: `redact()` from `tools/redaction-config.ts` must be applied to all data returned from tools before it reaches the LLM.

### Integration Points

- `app-ai.ts` `handlers.post('/query')` — receives `{ query, budgetId }` today. Needs to also accept `{ budgetData: { transactions, accounts, categories } }`.
- `manager.ts` `runQuery()` — pass `budgetData` down to `WorkerInitData` or as a new `LOAD_BUDGET` payload field.
- `worker.ts` — `QUERY_AGENT` handler needs to call `createAgent(context, ...)` from `agent.ts` and return `processQuery(query)` result.

</code_context>

<specifics>
## Specific Ideas

- **E2EE solution** — User explicitly wants the client to pre-fetch data via `send()` and include it in the request body. This avoids any server-side budget file access entirely. This is the canonical approach for Phase 7.
- **90-day transaction window** — Chosen as the default snapshot scope because it covers the most common queries ("last month", "this quarter") without sending the full history.
- **No loot-core on server** — Tools should be rewritten to query in-memory data rather than calling `context.send()` against a server-side loot-core instance.

</specifics>

<deferred>
## Deferred Ideas

- **Larger transaction history** — Full budget history could be supported in a future phase if queries like "spending trends over 2 years" become important.
- **Server-side budget loading** — If the E2EE key management problem is ever solved (e.g., user submits key via secure channel), the server-side approach could be revisited.
- **Typed error codes** — Distinguishing budget-not-found vs. tool-error vs. LLM-failure with separate error codes deferred to a future phase.
- **Worker pooling / warm-up** — Fresh-per-request design accepted for v1.2; pooling deferred if latency becomes a problem.

</deferred>

---

_Phase: 07-worker-fix-budget-data-tools_
_Context gathered: 2026-04-25_
