# Phase 7: Worker Fix & Budget Data Tools - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-25
**Phase:** 07-worker-fix-budget-data-tools
**Areas discussed:** Budget E2EE key access

---

## Budget E2EE Key Access

| Option                      | Description                                                                                  | Selected |
| --------------------------- | -------------------------------------------------------------------------------------------- | -------- |
| Pass key in /ai/query body  | Client sends encryption key over HTTPS; server uses it to open file                          |          |
| Skip E2EE budgets initially | Only support unencrypted budgets for v1.2                                                    |          |
| Client-side data fetch      | Frontend fetches data locally via send(), ships payload with query — server never opens file | ✓        |

**User's choice:** Client-side data fetch. Frontend uses `send()` locally to get transactions, accounts, and categories, then sends them in the `/ai/query` request body. Server processes the received data with the AI agent.

**Notes:** "O frontend buscará os dados do orçamento localmente via send() (transações, contas, categorias) e os enviará junto com a query no body da requisição. O servidor não precisa abrir o arquivo de budget — apenas processa os dados recebidos com o agente de IA. Isso evita completamente o problema do E2EE."

---

## Payload Scope

| Option                 | Description                                                        | Selected |
| ---------------------- | ------------------------------------------------------------------ | -------- |
| Full snapshot          | Transactions (recent N), accounts, categories in one payload       | ✓        |
| Lazy / fetch-on-demand | Only account metadata upfront; worker requests more when tools ask |          |
| Query-driven slice     | Frontend infers data needed from question and sends targeted slice |          |

**User's choice:** Full snapshot — transactions (last 90 days), all accounts, all categories.

---

## Tool Wiring

| Option                          | Description                                                                     | Selected |
| ------------------------------- | ------------------------------------------------------------------------------- | -------- |
| In-memory query                 | Worker builds lightweight in-memory store; tools filter/query locally           | ✓        |
| Still use loot-core server-side | Hydrate a loot-core in-memory DB from payload so context.send() works unchanged |          |
| You decide                      | Claude picks simplest approach                                                  |          |

**User's choice:** In-memory query — no loot-core initialization needed on server side.

---

## Transaction Window

| Option             | Description                                                   | Selected |
| ------------------ | ------------------------------------------------------------- | -------- |
| Last 90 days       | Covers "last month", "this quarter" without oversized payload | ✓        |
| Current month only | Smallest payload; can't answer multi-month questions          |          |
| Full history       | Complete data; potentially very large                         |          |

**User's choice:** Last 90 days.

---

## Error Handling (WORKER-02)

| Option                     | Description                                                 | Selected |
| -------------------------- | ----------------------------------------------------------- | -------- |
| Single descriptive message | One error string explaining what failed                     | ✓        |
| Typed error codes          | Separate codes for payload-missing, tool-error, LLM-failure |          |
| You decide                 | Claude matches existing patterns in app-ai.ts               |          |

**User's choice:** Single descriptive message — consistent with current error pattern.

---

## Claude's Discretion

- Exact passing mechanism for budget payload (workerData vs. LOAD_BUDGET message body)
- Whether to rename LOAD_BUDGET to LOAD_PAYLOAD or keep for stability
- Internal shape of in-memory store
- How ToolContext is adapted for in-memory queries

## Deferred Ideas

- Full budget history as payload option (future phase)
- Server-side budget loading if E2EE key problem is solved later
- Typed error codes
- Worker pooling / warm-up for latency
